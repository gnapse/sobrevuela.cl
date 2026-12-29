import { loading } from '../portada/carga.js';
import { streetClearance } from './baquedano.js';
import { path } from './path.mjs';
import { lite, guard, fail } from '../portada/lite.js';
import { createScene } from './scene.js';
import { CATS, PLACES } from './places.mjs';
import { controls } from '../portada/controles.js';
import { plane, ease } from '../portada/agarre.js';
import { navigation } from '../portada/enlace.js';
import { opening } from '../portada/vuelo.js';
import { explorer } from '../portada/lugares.js';
import { createCard } from '../portada/ficha.js';
const $ = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;

const { first, select } = navigation(PLACES, lite);
const loader = loading();
guard($('c'));
const s = await createScene($('c'), lite, loader.update, { first, defer: true }).catch(e => {
  fail(e);
  throw e;
});
const card = createCard(),
  intro = opening(48000, first),
  rad = Math.PI / 180;
const at = p => {
  const tall = innerHeight > innerWidth,
    { x, z, h, a, d, y, f } = { ...p, ...(tall ? p.tall : {}) };
  return { x, z, h, a: a * rad, d, y, f: f * (tall ? 1.37 : 1) };
};
const eye = o => [o.x + Math.sin(o.a) * o.d, o.y, o.z + Math.cos(o.a) * o.d];
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const floor = o => {
  const [x, , z] = eye(o);
  if (Math.abs(x + 354) < 60 && z > -2340 && z < -1460)
    return s.ground(x, z) + Math.max(streetClearance(x, z), o.d * 0.1);
  return (
    s.ground(x, z) +
    Math.max(
      16,
      Math.min(
        145,
        38 + Math.hypot(x - 470, z + 230) * 0.085,
        Math.hypot(x + 300, z + 2610) * 0.04,
        45 + Math.hypot(x - 1053, z + 3332) * 0.1,
        38 + Math.hypot(x - 4870, z - 3510) * 0.09,
      ),
      o.d * 0.1,
    )
  );
};
const closeUps = PLACES.filter(
  p =>
    p.near &&
    (['gavina', 'balmaceda', 'estadio-cavancha', 'mallplaza', 'villanueva'].includes(p.id) ||
      p.x > 4000 ||
      p.id === 'ruta-16' ||
      p.id === 'zofri' ||
      p.id === 'tierra-de-campeones'),
);
const lim = o => {
  o.x = clamp(o.x, -2000, 8000);
  o.z = clamp(o.z, -6000, 9000);
  const street = Math.hypot(o.x + 354, o.z - clamp(o.z, -2350, -1460));
  const center = Math.max(0, Math.hypot(o.x + 305, o.z + 2620) - 410);
  const coast = Math.min(Math.hypot(o.x + 820, o.z + 3440), Math.hypot(o.x + 155, o.z - 27));
  const local = Math.min(
    Math.hypot(o.x + 721, o.z + 1943),
    Math.hypot(o.x - 156, o.z + 69),
    ...closeUps.map(p => Math.hypot(o.x - p.x, o.z - p.z)),
  );
  o.d = clamp(o.d, Math.min(500, 90 + local * 0.55, 14 + street * 0.65, 32 + center * 0.7, 155 + coast * 0.5), 6800);
  o.y = clamp(o.y, Math.max(floor(o), s.ground(o.x, o.z) + 8), s.ground(o.x, o.z) + o.d * 3);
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
const markPhoto = explorer(PLACES, go, CATS);
function mark(p) {
  markPhoto(p?.id);
}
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
  s.maps.approach(p.x, p.z);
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
    const k = u ** 4,
      end = at(PLACES.find(p => p.id === 'plaza-prat')),
      base = path.at(-1);
    for (const [j, key] of ['x', 'z', 'h', 'a', 'd', 'y', 'f'].entries())
      o[key] +=
        k * (end[key] - (key === 'a' ? Math.PI * 2 : 0) - base[j] * (key === 'a' ? rad : key === 'f' ? 1.37 : 1));
  }
  return o;
};
// Pausing the opening flight also reveals the close-up labels.
$('play').addEventListener('click', () => (dirty = true));
const names = s.labels(PLACES, go);
$('lab').onclick = () => {
  const hidden = !$('labels').hidden;
  $('lab').setAttribute('aria-pressed', !hidden);
  $('labels').hidden = $('mini').hidden = hidden;
  dirty = true;
};
for (const id of ['ui', 'mini', 'cr', 'go']) $(id).hidden = false;
loader.finish();
if (first) arrive(first);
addEventListener('resize', () => {
  s.resize();
  dirty = true;
});

window.view = {
  get done() {
    return s.background.done && s.maps.done;
  },
  scene: s,
  get busy() {
    return intro.playing || !!trip || !!s.detail?.pending;
  },
  get now() {
    return now;
  },
  go: id => go(PLACES.find(p => p.id === id)),
  look(p) {
    intro.stop();
    trip = null;
    now = at(p);
    goal = { ...now };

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
  if (s.maps.step(reduced ? 350 : dt)) dirty = true;
  let draw = hands.fresh() || dirty || s.detail?.pending;
  if (intro.active) {
    const u = intro.frame(t);
    now = flight(u);
    goal = { ...now };
    draw ||= intro.playing;
    if (u >= 1) {
      intro.stop();
      hands.playing(false);
      mark(PLACES.find(p => p.id === 'plaza-prat'));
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
    s.shot(eye(now), [now.x, s.ground(now.x, now.z) + now.h, now.z], now.f);
    if (!$('labels').hidden) names(now, card.open ? chosen : null, intro.playing || !!trip);
    dirty = false;
  }
}
requestAnimationFrame(loop);
