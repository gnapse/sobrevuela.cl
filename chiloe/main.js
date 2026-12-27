// The middle of Chiloé: an opening flight, and then a scene to move around, with a menu of places. ?v=<name> opens one, ?movil the light scene for phones
import { createScene } from './scene.js';
import { controls } from '../portada/controles.js';
import { plane, ease } from '../portada/agarre.js';
import { flight, view as seenFrom } from '../valle-del-elqui/viaje.js';
import { hop } from './cerca.js';
import { explorer } from '../portada/lugares.js';
import { PLACES, CATS, NEAR } from './places.mjs';
import { createNames } from './nombres.js';
import { MARKS, CHURCHES, ROUTE, SIGNS } from './nombres.mjs';
import { CARDS, churchCard } from './fichas.mjs';
import { path, DUR } from './path.mjs';
import { lite, guard, fail } from '../portada/lite.js';
import { createCard } from '../chile/ficha.js';
const $ = i => document.getElementById(i),
  c = $('c'),
  dpr = Math.min(devicePixelRatio || 1, 1.5),
  size = () => [Math.round(innerWidth * dpr), Math.round(innerHeight * dpr)],
  RAD = Math.PI / 180,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  tall = () => innerHeight > innerWidth,
  MOVE = !matchMedia('(prefers-reduced-motion:reduce)').matches;
// The scene is built in steps. The page is drawn between them, so it shows how it goes
const say = v => {
    $('load').textContent = `Cargando Chiloé… ${Math.floor(v * 100)}%`;
    return new Promise(r => setTimeout(r, 30));
  },
  broken = m => {
    $('load').textContent = 'No se pudo cargar la escena: ' + m;
    $('load').className = '';
  };
// A phone goes to the recorded flight instead, see portada/lite.js
guard(c);
if (!lite) c.addEventListener('webglcontextlost', () => broken('el navegador cerró los gráficos. Recarga la página.'));
let s;
try {
  s = await createScene(c, ...size(), say, { lite });
} catch (e) {
  if (lite) fail();
  broken(e.message);
  throw e;
}
// A tall screen sees less to the sides: from far away, and at the letters, it gets a wider lens
const at = p => {
    const { x, z, h, a, d, y, f, wide = d > 1000 } = { ...p, ...(tall() && p.tall) };
    return { x, z, h, a: a * RAD, d, y, f: f * (tall() && wide ? 1.35 : 1) };
  },
  eye = o => [o.x + Math.sin(o.a) * o.d, o.y, o.z + Math.cos(o.a) * o.d],
  over = (x, z) => {
    let m = s.ground(x, z) + s.top(x, z);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) m = Math.max(m, s.ground(x + i * 5, z + j * 5));
    return m;
  };
// How close the camera may come: 16 m at the letters, 30 m at the church and the palafitos, 420 m elsewhere, and in between it grows with the distance
const closest = o =>
  Math.min(420, ...NEAR.map(([x, z, r, d]) => d + Math.max(0, Math.hypot(o.x - x, o.z - z) - r) * 0.9));
const lim = o => {
  o.x = clamp(o.x, -12500, 34500);
  o.z = clamp(o.z, -20500, 22500);
  const n = closest(o);
  o.d = clamp(o.d, n, 48000);
  const [ex, , ez] = eye(o),
    g = s.ground(o.x, o.z),
    // Away from the places made by hand, or far back from them, the camera looks from higher up
    k = Math.max(clamp((n - 45) / 200, 0, 1), clamp((o.d - 90) / 230, 0, 1)),
    // From far away it may look lower, towards the horizon
    tilt = 0.34 - 0.2 * clamp(Math.log2(o.d / 1500) / 3, 0, 1);
  o.y = clamp(o.y, Math.max(over(ex, ez) + 2.2 + 43 * k, g + 1.6 + o.d * tilt * k), g + o.d * 2.2 + 30);
  return o;
};
// The first view: the opening flight, unless the address names a place
const first = PLACES.find(v => v.id === new URLSearchParams(location.search).get('v'));
let now = at(first ?? PLACES[0]),
  goal = { ...now },
  flying = !first,
  trip = null,
  t0 = 0,
  dirty = true;
// The card of a place opens on arrival
const card = createCard(),
  arrive = p => {
    mark(p.id);
    if (CARDS[p.id]) card.show(CARDS[p.id]);
  };
const free = () => {
  if (flying) {
    flying = false;
    const [p, t, f] = path(clamp((performance.now() - t0) / DUR, 0, 1), tall()),
      h = Math.hypot(p[0] - t[0], p[2] - t[2]);
    // It looks at the first ground in front, so that a hand can take it
    now = seenFrom({ p, a: Math.atan2(p[0] - t[0], p[2] - t[2]), dip: Math.atan2(p[1] - t[1], h), f }, s.ground, 40000);
    goal = lim({ ...now });
    hands.playing(false);
  }
  if (trip) {
    trip = null;
    // On its way it may look at a point in the air: a hand needs the ground under it
    if (now.h > 20) {
      const [x, , z] = eye(now),
        dip = Math.atan2(now.y - s.ground(now.x, now.z) - now.h, now.d);
      if (dip > 0.05) now = seenFrom({ p: [x, now.y, z], a: now.a, dip, f: now.f }, s.ground, 3000);
    }
    goal = lim({ ...now });
  }
  mark();
};
const go = p => {
  free();
  card.close();
  const b = lim(at(p)),
    way = hop(now, b, s.ground, over) ?? flight(now, b, s.ground);
  trip = { p, b, way, t: performance.now(), ms: MOVE ? way.ms : 1 };
  mark(p.id);
};
const mark = explorer(PLACES, go, CATS);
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
  goal.x += (cs * r - sn * f) * goal.d;
  goal.z += (-sn * r - cs * f) * goal.d;
  goal.y += s.ground(goal.x, goal.z) - g0;
  lim(goal);
};
const turn = (a, p) => {
  free();
  goal.a -= a * RAD;
  goal.y += p * 10 * Math.max(0.02, goal.d / 1650);
  lim(goal);
};
const state = () => ({ now, goal }),
  hands = controls({
    state,
    free,
    tap: () => card.close(),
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
// The names on the map, and the layers of the menu «Vista»
const names = createNames(s, MARKS, SIGNS, {
  // A church without a model: its card, and a look at its place from high up if the landscape has it in detail
  open: (m, focus) => {
    if (m.go) return go(PLACES.find(p => p.id === m.go));
    const o = { x: m.x, z: m.z, h: 0, a: now.a / RAD, d: 1500, y: s.ground(m.x, m.z) + 620, f: 36 };
    if (Math.abs(m.x - 11000) < 23000 && Math.abs(m.z - 1000) < 21000) go({ ...o, card: churchCard(m.card) });
    else {
      free();
      card.show(churchCard(m.card), { focus });
    }
  },
  room: (x, y, w) => {
    const under = b =>
      b.width && x + w / 2 > b.left - 6 && x - w / 2 < b.right + 6 && y > b.top - 6 && y < b.bottom + 34;
    return (
      hands.room(x, y, w) &&
      !under($('mini').getBoundingClientRect()) &&
      !(card.open && under($('card').getBoundingClientRect()))
    );
  },
});
const layer = (id, load) => {
  const b = $(id),
    t = b.querySelector('.t'),
    name = t.textContent;
  let show;
  b.onclick = async () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.disabled = true;
    try {
      show ??= await load();
      show(on);
      b.setAttribute('aria-pressed', on);
      t.textContent = name;
    } catch (e) {
      console.error(e);
      t.textContent = 'No se pudo cargar. Probar de nuevo';
    }
    b.disabled = false;
  };
};
const group = list => {
  const l = list.map(names.add);
  return on => l.forEach(m => (m.hide = !on));
};
layer('ruta', async () => {
  const line = await (await import('./ruta.js')).createRoute(s, dpr),
    tags = group(ROUTE);
  return on => (line(on), tags(on));
});
layer('iglesias', () => group(CHURCHES));
$('lab').onclick = () => {
  const on = $('lab').getAttribute('aria-pressed') !== 'true';
  $('lab').setAttribute('aria-pressed', on);
  $('labels').hidden = $('mini').hidden = !on;
};
$('play').onclick = () => {
  if (flying) return free();
  trip = null;
  mark();
  card.close();
  flying = true;
  t0 = performance.now();
  hands.playing(true);
};
hands.playing(flying);
for (const i of ['go', 'cr', 'ui', 'layers', 'mini']) $(i).hidden = false;
addEventListener('resize', () => {
  s.resize(...size());
  dirty = true;
});
$('load').className = 'off';
if (first) arrive(first);
let fixed;
window.view = {
  s,
  get now() {
    return now;
  },
  get busy() {
    return !!trip || flying || s.busy;
  },
  // For the pictures of the menu: at once
  go(id) {
    view.look(id);
    mark(id);
  },
  // For the pictures: a fixed camera, or a free one given by its place, its target and its lens
  look(p, ms = 3000) {
    if (flying) free();
    trip = null;
    now = at(typeof p === 'string' ? PLACES.find(v => v.id === p) : p);
    goal = { ...now };
    fixed = ms;
    raw = null;
  },
  shot(p, t, f, ms = 3000) {
    if (flying) free();
    fixed = ms;
    raw = [p, t, f];
  },
};
let raw = null,
  last = 0,
  n = 0,
  tick = performance.now();
t0 = performance.now();
(function loop(t) {
  requestAnimationFrame(loop);
  const dt = clamp(t - last || 16, 1, 100);
  last = t;
  if (MOVE) s.time((fixed ?? t) / 1000);
  if (raw) s.shot(...raw);
  else if (flying) {
    const u = clamp((t - t0) / DUR, 0, 1);
    s.shot(...path(u, tall()));
    if (u >= 1) {
      free();
      goal = lim(at(PLACES.find(p => p.id === 'iglesia')));
      now = { ...goal };
      arrive(PLACES.find(p => p.id === 'iglesia'));
    }
  } else {
    if (trip) {
      const u = clamp((t - trip.t) / trip.ms, 0, 1);
      now = u < 1 ? (trip.way.view?.(u) ?? seenFrom(trip.way.at(u), s.ground, 40000)) : trip.b;
      if (u >= 1) {
        goal = { ...now };
        const { p } = trip;
        trip = null;
        if (p.card) card.show(p.card);
        else arrive(p);
      }
    } else if (!fixed) {
      ease(now, goal, 1 - Math.exp(-dt / 140), s.ground);
      const [ex, , ez] = eye(now);
      now.y = Math.max(now.y, over(ex, ez) + 1.6);
    }
    s.shot(eye(now), [now.x, s.ground(now.x, now.z) + now.h, now.z], now.f);
  }
  names.update();
  dirty = false;
  n++;
  if (t - tick > 1000) {
    window.fps = (n * 1000) / (t - tick);
    n = 0;
    tick = t;
  }
})(performance.now());
