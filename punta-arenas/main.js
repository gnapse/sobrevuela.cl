import { loading } from '../portada/carga.js';
import { lite, guard, fail } from '../portada/lite.js';
import { distanceToPier } from './muelles.js';
import { createScene } from './scene.js';
import { PLACES, CATS } from './places.mjs';
import { points } from './puntos.mjs';
import { labels } from './rotulos.js';
import { search } from './busqueda.js';
import { controls } from '../portada/controles.js';
import { plane, ease } from '../portada/agarre.js';
import { navigation } from '../portada/enlace.js';
import { opening } from '../portada/vuelo.js';
import { explorer } from '../portada/lugares.js';
import { createCard } from '../portada/ficha.js';
const $ = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;
const places = [...PLACES, ...points];
const { first, select } = navigation(places, lite);
const loader = loading();
guard($('c'));
const s = await createScene($('c'), lite, loader.update, { deferDistricts: !first && !reduced }).catch(e => {
  fail(e);
  throw e;
});
const card = createCard(),
  intro = opening(41000, first),
  rad = Math.PI / 180;
const at = p => {
  const tall = innerHeight > innerWidth,
    { x, z, h, a, d, y, f } = { ...p, ...(tall ? p.tall : {}) };
  return { x, z, h, a: a * rad, d, y: p.group ? s.ground(x, z) + y : y, f: f * (tall ? 1.37 : 1) };
};
const eye = o => [o.x + Math.sin(o.a) * o.d, o.y, o.z + Math.cos(o.a) * o.d];
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const ancudDistance = (x, z) => Math.hypot(x - 40363, z + 26126);
const floor = o => {
  const [x, , z] = eye(o);
  const tower =
    Math.hypot(x - 39951, z + 27015) < 34 ||
    Math.hypot(x - 39501, z + 26265) < 10 ||
    Math.hypot(x - 39615, z + 26130) < 31
      ? 35
      : Math.hypot(x - 39677, z + 26223) < 35
        ? 31
        : 0;
  const pier = 4.2 + 14.8 * clamp((distanceToPier(x, z) - 6) / 30, 0, 1);
  const d = ancudDistance(x, z);
  const low = Math.min(pier, 8 + 11 * clamp((d - 51) / 14, 0, 1));
  const dx = x - 40368,
    dz = z + 26199;
  const outside = Math.max(0, Math.abs(0.936 * dx - 0.352 * dz) - 31, Math.abs(0.352 * dx + 0.936 * dz) - 11);
  const hotel = Math.max(0, 44 - 2 * Math.max(0, Math.hypot(x - 39742, z + 25876) - 24), 30 - 2.5 * outside);
  return s.ground(x, z) + Math.max(tower, hotel, 15 - d * 0.71, Math.min(190, Math.max(low, o.d * 0.067)));
};
const lim = o => {
  o.x = clamp(o.x, 32400, 45000);
  o.z = clamp(o.z, -44700, -22200);
  let closest = 260;
  for (const p of places) {
    const dx = o.x - p.x,
      dz = o.z - p.z;
    if (Math.abs(dx) > 280 || Math.abs(dz) > 280) continue;
    closest = Math.min(closest, Math.max(38, (Math.hypot(dx, dz) - 55) * 1.2));
  }
  const pier = distanceToPier(o.x, o.z);
  // Beyond the detailed city tiles the airport and Laguna Lynch are seen at map scale.
  const cityLimit = Math.max(0, -o.z - 32220, 36000 - o.x) * 0.31;
  const near = Math.min(closest, 14 + ancudDistance(o.x, o.z) * 0.67, 6 + Math.max(0, pier - 6) * 1.5);
  o.d = clamp(o.d, Math.max(near, cityLimit), 6400);
  o.y = clamp(o.y, floor(o), s.ground(o.x, o.z) + o.d * 2.8);
  return o;
};
let now = at(first ?? PLACES[0]),
  goal = { ...now },
  trip,
  chosen,
  dirty = true;
const free = () => {
  if (!intro.active && !trip) return;
  goal = lim({ ...now });
  if (intro.active) {
    intro.stop();
    hands.playing(false);
  }
  trip = null;
  mark();
  chosen = null;
  select();
  dirty = true;
};
const state = () => ({ now, goal });
const hands = controls({
  state,
  free,
  hold: plane({ state, ground: s.ground, lim }),
  tap: () => {
    card.close();
    dirty = true;
  },
  move: (r, f) => {
    free();
    const { x, z, a, d } = goal;
    goal.x += (Math.cos(a) * r - Math.sin(a) * f) * d;
    goal.z -= (Math.sin(a) * r + Math.cos(a) * f) * d;
    goal.y += s.ground(goal.x, goal.z) - s.ground(x, z);
    lim(goal);
  },
  turn: (a, p) => {
    free();
    goal.a -= a * rad;
    goal.y += p * goal.d * 0.012;
    lim(goal);
  },
  zoom: k => {
    free();
    const y = s.ground(goal.x, goal.z) + goal.h;
    goal.y = y + (goal.y - y) * k;
    goal.d *= k;
    lim(goal);
  },
  north: () => {
    free();
    goal.a = Math.round(goal.a / 2 / Math.PI) * 2 * Math.PI;
    lim(goal);
  },
  heading: () => now.a / rad,
});
const markPhoto = explorer(PLACES, go, CATS, places);
function mark(p) {
  markPhoto(p?.id);
  if (p?.group) $('where').textContent = p.name;
}
search(places, CATS, go);
function arrive(p, focus = false) {
  goal.y = now.y = Math.max(floor(now), now.y);
  mark(p);
  chosen = p;
  card.show(p.data, {
    focus,
    onclose: inside => {
      if (inside) $('go').firstElementChild.focus({ focusVisible: false });
      dirty = true;
    },
  });
  dirty = true;
}
function go(p, focus = false) {
  free();
  card.close();
  select(p);
  mark(p);
  const end = at(p),
    diff = end.a - now.a;
  end.a = now.a + Math.atan2(Math.sin(diff), Math.cos(diff));
  const [x, , z] = eye(now),
    [u, , v] = eye(end);
  const l = Math.hypot(x - u, z - v);
  trip = {
    p,
    focus,
    from: { ...now },
    end,
    start: performance.now(),
    ms: reduced ? 1 : clamp(1300 + Math.sqrt(l) * 58, 1650, 5500),
    rise: l * 0.18,
  };
}
intro.connect(hands, () => {
  trip = null;
  card.close();
  mark();
  chosen = null;
  select();
});
// Continuous arrival from offshore. Targets travel along the quay before
// rising above the civic centre. Hermite slopes vanish at both endpoints.
const path = [
  [39834, -25982, 0, 51, 2920, 924, 44],
  [40128, -26079, 3, 42, 1020, 363, 44],
  [40350, -26131, 5, 29, 322, 148, 46],
  [40362, -26151, 6, 18, 157, 77, 46],
  [40115, -26003, 5, 44, 252, 98, 46],
  [39888, -25892, 4, 61, 319, 119, 45],
  [39662, -25622, 5, 63, 454, 147, 44],
  [39616, -25871, 5, 43, 467, 144, 44],
  [39582, -26137, 5, 36, 358, 133, 45],
  [39583, -26249, 5, 11, 229, 130, 44],
  [39592, -26250, 5, -12, 179, 123, 43],
];
const flight = u => {
  const t = u * (path.length - 1),
    i = Math.min(path.length - 2, Math.floor(t)),
    q = t - i;
  const [x, z, h, a, d, y, f] = path[i].map((v, k) => {
    const b = path[i + 1][k],
      m = i ? (b - path[i - 1][k]) * 0.5 : 0,
      n = path[i + 2] ? (path[i + 2][k] - v) * 0.5 : 0;
    return v + (b - v) * q * q * (3 - 2 * q) + q * (1 - q) * ((1 - q) * m - q * n);
  });
  const o = at({ x, z, h, a, d, y, f });
  if (innerHeight > innerWidth) {
    const k = u * u * (3 - 2 * u),
      end = at(PLACES[1]),
      base = path.at(-1);
    for (const [j, key] of ['x', 'z', 'h', 'a', 'd', 'y', 'f'].entries())
      o[key] += k * (end[key] - base[j] * (key === 'a' ? rad : key === 'f' ? 1.37 : 1));
  }
  return o;
};
// Pausing the opening flight also reveals the close-up labels.
$('play').addEventListener('click', () => (dirty = true));
const layers = {};
for (const button of document.querySelectorAll('#opts .opt')) {
  const key = button.id;
  layers[key] = button.getAttribute('aria-pressed') === 'true';
  button.onclick = () => {
    layers[key] = !layers[key];
    button.setAttribute('aria-pressed', layers[key]);
    if (layers[key] && $('labels').hidden) $('lab').click();
    dirty = true;
  };
}
const names = labels(s, places, go, hands, layers);
$('lab').onclick = () => {
  const hidden = !$('labels').hidden;
  $('lab').setAttribute('aria-pressed', !hidden);
  $('labels').hidden = $('mini').hidden = hidden;
  dirty = true;
};
for (const id of ['ui', 'mini', 'cr', 'go', 'layers']) $(id).hidden = false;
loader.finish();
if (first) arrive(first);
addEventListener('resize', () => {
  s.resize();
  dirty = true;
});
let fixed;
window.view = {
  get done() {
    return s.background.done;
  },
  scene: s,
  get busy() {
    return intro.playing || !!trip || !!s.detail?.pending;
  },
  get now() {
    return now;
  },
  go: id => go(places.find(p => p.id === id)),
  look(p, ms) {
    intro.stop();
    trip = null;
    now = at(p);
    goal = { ...now };
    fixed = ms;
    dirty = true;
  },
};
let last = 0;
function loop(t) {
  // Recovery reloads the page or replaces the scene with a video.
  if (s.R.getContext().isContextLost()) return;
  requestAnimationFrame(loop);
  if (s.background.step(trip?.end)) dirty = true;
  const dt = clamp(t - last, 1, 90);
  last = t;
  let draw = hands.fresh() || dirty || s.detail?.pending || (!reduced && !intro.active);
  if (intro.active) {
    const u = intro.frame(t);
    now = flight(u);
    goal = { ...now };
    draw ||= intro.playing;
    if (u >= 1) {
      intro.stop();
      hands.playing(false);
      arrive(PLACES[1]);
    }
  } else if (trip) {
    const v = clamp((t - trip.start) / trip.ms, 0, 1),
      k = v * v * (3 - 2 * v);
    for (const key in now) now[key] = trip.from[key] * (1 - k) + trip.end[key] * k;
    now.y += trip.rise * 4 * k * (1 - k);
    draw = true;
    if (v === 1) {
      goal = { ...now };
      arrive(trip.p, trip.focus);
      trip = null;
    }
  } else if (ease(now, goal, 1 - Math.exp(-dt / 140), s.ground) > 0.001) draw = true;
  now.y = Math.max(now.y, floor(now));
  if (draw) {
    s.shot(eye(now), [now.x, s.ground(now.x, now.z) + now.h, now.z], now.f, fixed ?? (reduced ? 0 : t));
    if (!$('labels').hidden) names(now, card.open ? chosen : null, intro.playing || !!trip);
    dirty = false;
  }
}
requestAnimationFrame(loop);
