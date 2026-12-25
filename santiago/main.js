import { createScene } from './scene.js';
import { lite, guard, fail, touchHelp } from '../portada/lite.js';
import { explorer } from '../portada/lugares.js';
import { path } from './path.mjs';
import { PLACES, CLOSE, CATS, MARKS, SPOTS } from './places.mjs';
import { unpack } from './unpack.js';
const $ = i => document.getElementById(i),
  c = $('c'),
  dpr = Math.min(devicePixelRatio || 1, 1.5),
  size = () => [Math.round(innerWidth * dpr), Math.round(innerHeight * dpr)];
guard(c);
touchHelp();
let s, top, ways;
try {
  [s, top, ways] = await Promise.all([
    createScene(
      c,
      ...size(),
      v => {
        $('load').textContent = v < 1 ? `Cargando Santiago… ${Math.floor(v * 100)}%` : 'Construyendo la ciudad…';
      },
      // Scripts that record the page need the whole city from the start
      { lite, staged: !lite && !globalThis.KEEP && !globalThis.FILM },
    ),
    fetch('data/web/top.bin')
      .then(r => r.blob())
      .then(unpack)
      .then(({ head: h, r }) => r.grid(h.rows, h.cols, h.unit)),
    fetch('data/web/streets.json')
      .then(r => (r.ok ? r.json() : []))
      .catch(() => []),
  ]);
} catch (e) {
  if (lite) fail();
  $('load').textContent = 'No se pudo cargar la escena: ' + e.message;
  throw e;
}
// Where the camera may come close: x, z, how far around, closest zoom
const NEARBY = [...PLACES.filter(p => p.near).map(p => [p.x, p.z, ...p.near]), ...CLOSE];
const tall = () => innerHeight > innerWidth,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  RAD = Math.PI / 180,
  DUR = 24000;
// Highest roof or ground near a point, so the camera stays above it. Looks less far around at the places with a close view
const over = (x, z) => {
  let m = s.ground(x, z);
  const c = Math.floor((x + 14000) / 20),
    r = Math.floor((14000 - z) / 20);
  const k = NEARBY.some(n => Math.hypot(x - n[0], z - n[1]) < n[2] + n[3]) ? 1 : 2;
  for (let i = -k; i <= k; i++)
    for (let j = -k; j <= k; j++)
      if (r + i >= 0 && r + i < 1320 && c + j >= 0 && c + j < 1200) m = Math.max(m, top[(r + i) * 1200 + c + j]);
  return m;
};
const at = p => ({ x: p.x, z: p.z, h: p.h, a: p.a * RAD, d: p.d, y: p.y ?? s.ground(p.x, p.z) + p.up, f: p.f }),
  eye = o => [o.x + Math.sin(o.a) * o.d, o.y, o.z + Math.cos(o.a) * o.d];
let now = at(PLACES[0]),
  goal = { ...now },
  flying = true,
  trip = null,
  t0 = performance.now(),
  dirty = true,
  drag = new Map(),
  pinch = null;
const SOUTH = 12400,
  lim = o => {
    o.x = clamp(o.x, -9500, 9400);
    o.z = clamp(o.z, -3500, SOUTH);
    o.d = clamp(o.d, NEARBY.find(n => Math.hypot(o.x - n[0], o.z - n[1]) < n[2])?.[3] ?? 300, 7000);
    const [ex, , ez] = eye(o);
    o.y = clamp(
      o.y,
      Math.max(over(ex, ez) + 35, s.ground(o.x, o.z) + (o.d < 200 ? 30 : 45)),
      Math.max(3200, s.ground(ex, ez) + 500),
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
const mark = explorer(PLACES, p => go(p), CATS);
let am = false,
  sunAt = '300,21';
const light = (m, at = m ? [62, 24] : [300, 21]) => {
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
    up: Math.min(700, l * 0.09),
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
  goal.h = Math.min(goal.h, Math.max(40, goal.h * 0.985));
  goal.y += s.ground(goal.x, goal.z) - g0;
  lim(goal);
};
const turn = (a, y) => {
  free();
  goal.a += a;
  goal.y += y * Math.max(0.35, goal.d / 1650);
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
for (const m of [$('cr'), $('go'), $('layers')]) {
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
// Names that show only near the camera. Streets have points where the name can stand: x, height, z, direction. The widest streets can show their name twice
const roof = (x, z) => {
  const c = Math.floor((x + 14000) / 20),
    r = Math.floor((14000 - z) / 20),
    g = s.ground(x, z);
  return r >= 0 && r < 1320 && c >= 0 && c < 1200 ? Math.max(g, top[r * 1200 + c]) : g;
};
const tag = (cl, name) => {
  const l = document.createElement('span');
  l.className = cl;
  l.textContent = name;
  l.style.visibility = 'hidden';
  $('labels').append(l);
  return l;
};
for (const p of SPOTS) {
  p.el = tag(p.kind || 'spot' + (p.type ? ' ' + p.type : ''), p.name);
  p.v = new s.T.Vector3(
    p.x,
    p.kind
      ? s.height(p.x, p.z) + (p.kind === 'comuna' ? 90 : 25)
      : Math.max(roof(p.x, p.z), s.ground(p.x, p.z) + 8) + 3,
    p.z,
  );
  p.far ??= p.kind ? 3200 : (p.rank < 2 ? 2800 : 1500) + (p.type ? 500 : 0);
}
const COMUNAS = SPOTS.filter(p => p.kind === 'comuna'),
  NEAR = SPOTS.filter(p => p.kind !== 'comuna');
const STREETS = ways.map(([name, rank, a]) => {
  const pts = [];
  for (let i = 0; i < a.length; i += 3) {
    const t = a[i + 2] * RAD;
    pts.push({ x: a[i], y: s.ground(a[i], a[i + 1]) + 3, z: a[i + 1], dx: Math.cos(t) * 60, dz: Math.sin(t) * 60 });
  }
  return {
    rank,
    pts,
    far: [0, 4500, 2400, 1000][rank],
    tags: Array.from({ length: rank < 2 ? 2 : 1 }, () => ({ el: tag('street', name) })),
  };
});
for (const o of [...SPOTS, ...STREETS.flatMap(w => w.tags)]) o.w = o.el.offsetWidth;
// A click on a name goes to its view if the menu has one, or else to a plain view from the side the camera is on
const visit = (l, name, x, z, wide) => {
  l.classList.add('go');
  l.onclick = () =>
    go(
      PLACES.find(p => p.name === name) ?? {
        x,
        z,
        h: 8,
        a: Math.round(now.a / RAD),
        d: wide ? 750 : 480,
        up: wide ? 320 : 230,
        f: 36,
      },
    );
};
for (const p of SPOTS) visit(p.el, p.name, p.x, p.z, p.kind);
for (const m of MARKS) if (m.x > -9500 && m.x < 9400 && m.z > -3500 && m.z < SOUTH) visit(m.el, m.name, m.x, m.z, true);
const show = (o, on) => {
  if (o.on !== on) {
    o.on = on;
    o.el.style.visibility = on ? '' : 'hidden';
    o.el.classList.toggle('on', on);
  }
};
// No roof or hill between a point and the camera. The first metres do not count: the roof grid has 20 m cells, so the houses next to a street would hide it
const clear = (x, y, z, skip) => {
  const p = s.cam.position,
    X = p.x - x,
    Y = p.y - y,
    Z = p.z - z,
    l = Math.hypot(X, Z);
  for (let d = skip; d < l; d += 18) {
    const h = y + (Y * d) / l;
    if (h > y + 420) break;
    if (roof(x + (X * d) / l, z + (Z * d) / l) > h) return false;
  }
  return true;
};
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
// The metro and the cycle lanes are never on together
const off = id => $(id).getAttribute('aria-pressed') === 'true' && $(id).click();
// Metro: downloaded the first time. The city loses most of its colour under it
let metro = null,
  rail = false;
$('metro').onclick = async () => {
  const b = $('metro'),
    on = !rail;
  if (b.disabled) return;
  if (!metro) {
    b.disabled = true;
    b.setAttribute('aria-busy', true);
    try {
      const { createMetro } = await import('./metro.js');
      const add = l => {
        for (const p of l) {
          p.w = 0;
          if (!p.el.onclick) visit(p.el, null, p.x, p.z, true);
          show(p, false);
        }
        dirty = true;
      };
      metro = await createMetro(s, dpr, tag, add, $('future'));
      add(metro.stations);
      $('legend').append(metro.legend);
      const x = document.createElement('button');
      x.className = 'x';
      x.setAttribute('aria-label', 'Cerrar y ocultar el metro');
      x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden=true><path d="M6 6l12 12M18 6 6 18"/></svg>';
      x.onclick = () => {
        if (rail) b.click();
      };
      $('legend').append(x);
    } catch (e) {
      console.error(e);
      b.querySelector('.t').textContent = 'No se pudo cargar el metro. Probar de nuevo';
      return;
    } finally {
      b.disabled = false;
      b.removeAttribute('aria-busy');
    }
  }
  if (on) off('bikes');
  rail = on;
  b.setAttribute('aria-pressed', on);
  b.querySelector('.t').textContent = 'Metro y trenes';
  $('legend').hidden = !on;
  $('future').hidden = !on;
  metro.group.visible = on;
  s.saturation(on ? 0.35 : 1.25);
  for (const o of on ? [...SPOTS, ...STREETS.flatMap(w => w.tags)] : metro.stations) show(o, false);
  dirty = true;
};
// Borders of the districts: downloaded the first time
let borders = null;
$('borders').onclick = async () => {
  const b = $('borders');
  if (b.disabled) return;
  if (!borders) {
    b.disabled = true;
    b.setAttribute('aria-busy', true);
    try {
      const { createBorders } = await import('./comunas.js');
      borders = await createBorders(s, dpr);
    } catch (e) {
      console.error(e);
      b.querySelector('.t').textContent = 'No se pudieron cargar los límites. Probar de nuevo';
      return;
    } finally {
      b.disabled = false;
      b.removeAttribute('aria-busy');
    }
    b.querySelector('.t').textContent = 'Límites de comunas';
  }
  const on = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', on);
  borders.group.visible = on;
  if (!on) for (const p of COMUNAS) show(p, false);
  dirty = true;
};
// Cycle lanes and bike stations: downloaded the first time
let bikes = null;
$('bikes').onclick = async () => {
  const b = $('bikes');
  if (b.disabled) return;
  if (!bikes) {
    b.disabled = true;
    b.setAttribute('aria-busy', true);
    try {
      const { createBikes } = await import('./ciclovias.js');
      bikes = await createBikes(s, dpr, tag, text => {
        $('bikenote').textContent = text;
        dirty = true;
      });
      for (const p of bikes.stations) visit(p.el, null, p.x, p.z);
    } catch (e) {
      console.error(e);
      b.querySelector('.t').textContent = 'No se pudieron cargar las ciclovías. Probar de nuevo';
      return;
    } finally {
      b.disabled = false;
      b.removeAttribute('aria-busy');
    }
    b.querySelector('.t').textContent = 'Ciclovías y Bike Santiago';
  }
  const on = b.getAttribute('aria-pressed') !== 'true';
  if (on) off('metro');
  b.setAttribute('aria-pressed', on);
  $('bikeleg').hidden = !on;
  bikes.group.visible = on;
  if (on) bikes.ask();
  else for (const p of bikes.stations) show(p, false);
  dirty = true;
};
$('bikex').onclick = () => off('bikes');
$('lab').onclick = () => {
  const m = $('lab').getAttribute('aria-pressed') !== 'true';
  $('lab').setAttribute('aria-pressed', m);
  $('labels').hidden = !m;
};
playing(true);
for (const i of ['ui', 'cr', 'go', 'layers']) $(i).hidden = false;
$('load').className = 'off';
window.view = {
  go: p => go(PLACES.find(q => q.id === p) ?? p),
  get now() {
    return now;
  },
  get done() {
    return s.done;
  },
  get busy() {
    return !!trip || flying;
  },
};
const q = new s.T.Vector3(),
  labels = () => {
    const put = [],
      boxes = [],
      top0 = 40,
      bord = !!borders?.group.visible,
      bar = $('top').getBoundingClientRect(),
      leg = $(rail ? 'legend' : 'bikeleg').getBoundingClientRect(),
      under = (x, y, w) =>
        (x - w / 2 < bar.right + 6 && y < bar.bottom + 30) ||
        (leg.width && x - w / 2 < leg.right + 6 && y > leg.top - 4),
      free = (x, y, w) =>
        x > w / 2 + 4 && x < innerWidth - w / 2 - 4 && y > top0 && y < innerHeight - 60 && !under(x, y, w);
    // With the borders on, every district name on screen shows, before anything else
    if (bord) districts(boxes, free, true);
    const D = boxes.slice(); // A place hides when a hill is in front of the point its label stands on
    for (const p of PLACES)
      if (p.el) {
        q.copy(p.v).project(s.cam);
        const y = ((1 - q.y) / 2) * innerHeight - 16,
          on =
            q.z < 1 &&
            Math.abs(q.x) < 1.1 &&
            q.y > -1.1 &&
            y > top0 &&
            !under(((q.x + 1) / 2) * innerWidth, y, p.w || 120) &&
            s.seen(p.v.x, p.v.y + (p.hill ? 60 : 0), p.v.z);
        show(p, on);
        if (on) put.push([p, ((q.x + 1) / 2) * innerWidth, y]);
      }
    put.sort((a, b) => b[2] - a[2]);
    put.forEach((l, i) => {
      for (let j = 0; j < i; j++)
        if (Math.abs(put[j][1] - l[1]) < 120 && Math.abs(put[j][2] - l[2]) < 28) l[2] = put[j][2] - 28;
      const w = (l[0].w ||= l[0].el.offsetWidth);
      if (D.some(b => Math.abs(b[0] - l[1]) < (b[2] + w) / 2 + 8 && Math.abs(b[1] - l[2]) < 30))
        return show(l[0], false);
      l[0].el.style.transform = `translate(${l[1]}px,${l[2]}px) translate(-50%,-100%)`;
      boxes.push([l[1], l[2], w]);
    });
    // Mountains and other names: only when no hill hides them, and never on top of another label
    for (const m of MARKS) {
      q.copy(m.v).project(s.cam);
      const x = ((q.x + 1) / 2) * innerWidth,
        y = ((1 - q.y) / 2) * innerHeight - 8,
        w = (m.w ||= m.el.offsetWidth);
      const on =
        !(rail && m.rank > 4) &&
        q.z < 1 &&
        x > w / 2 &&
        x < innerWidth - w / 2 &&
        y > top0 &&
        !under(x, y, w) &&
        y < innerHeight - 60 &&
        !(m.far && (now.d < 300 || m.v.distanceTo(s.cam.position) > m.far)) &&
        !boxes.some(b => Math.abs(b[0] - x) < (b[2] + w) / 2 + 8 && Math.abs(b[1] - y) < 38) &&
        s.seen(m.v.x, m.v.y + 30, m.v.z);
      m.el.style.visibility = on ? '' : 'hidden';
      if (on) {
        boxes.push([x, y, w]);
        m.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
      }
    }
    (rail ? stops : close)(boxes, free, bord);
    if (bikes?.group.visible) racks(boxes, free);
  };
// Bike stations: the nearest few that no roof hides
const racks = (boxes, free) => {
  let left = Math.min(innerWidth, innerHeight) < 600 ? 3 : 8;
  const cam = s.cam.position;
  for (const p of bikes.stations) p.k = p.v.distanceTo(cam) * (p.on ? 0.8 : 1);
  for (const p of [...bikes.stations].sort((a, b) => a.k - b.k)) {
    let on = false;
    if (left > 0 && p.k < bikes.far * 0.7) {
      p.w ||= p.el.offsetWidth;
      q.copy(p.v).project(s.cam);
      const x = ((q.x + 1) / 2) * innerWidth,
        y = ((1 - q.y) / 2) * innerHeight - 11;
      on =
        q.z < 1 &&
        free(x, y, p.w) &&
        !boxes.some(b => Math.abs(b[0] - x) < (b[2] + p.w) / 2 + 8 && Math.abs(b[1] - y) < 30) &&
        clear(p.v.x, p.v.y, p.v.z, 30);
      if (on) {
        left--;
        boxes.push([x, y, p.w]);
        p.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
      }
    }
    show(p, on);
  }
};
// Stations: the ones with several lines first, then the nearest
const stops = (boxes, free) => {
  let left = Math.min(innerWidth, innerHeight) < 600 ? 9 : 28;
  const cam = s.cam.position;
  for (const p of metro.stations)
    p.k = p.v.distanceTo(cam) * (p.on ? 0.8 : 1) * (p.lines > 1 ? 0.45 : p.soon ? 0.6 : 1);
  for (const p of [...metro.stations].sort((a, b) => a.k - b.k)) {
    let on = false;
    if (left > 0) {
      p.w ||= p.el.offsetWidth;
      q.copy(p.v).project(s.cam);
      const x = ((q.x + 1) / 2) * innerWidth,
        y = ((1 - q.y) / 2) * innerHeight - 11;
      on =
        q.z < 1 &&
        free(x, y, p.w) &&
        !boxes.some(b => Math.abs(b[0] - x) < (b[2] + p.w) / 2 + 8 && Math.abs(b[1] - y) < 30) &&
        s.seen(p.v.x, p.v.y + 15, p.v.z);
      if (on) {
        left--;
        boxes.push([x, y, p.w]);
        p.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
      }
    }
    show(p, on);
  }
};
// Districts: only from some way off, and a few at a time. With the borders on (all), every one on screen that no hill hides
const districts = (boxes, free, all) => {
  const cam = s.cam.position,
    W = innerWidth,
    H = innerHeight,
    small = Math.min(W, H) < 600,
    near = now.d < 300 && !flying ? 900 : 1e9;
  let big = all ? 1e9 : small ? 5 : 12;
  for (const p of COMUNAS) p.k = p.v.distanceTo(cam);
  for (const p of COMUNAS.sort((a, b) => a.k - b.k)) {
    let on = false;
    if (big > 0 && (all || (near > 1e6 && p.k > 1700 && p.k < 16000))) {
      q.copy(p.v).project(s.cam);
      const x = ((q.x + 1) / 2) * W,
        y = ((1 - q.y) / 2) * H;
      on =
        q.z < 1 &&
        free(x, y, p.w) &&
        !boxes.some(b => Math.abs(b[0] - x) < (b[2] + p.w) / 2 + 8 && Math.abs(b[1] - y) < (small ? 40 : 32)) &&
        s.seen(p.v.x, p.v.y, p.v.z);
      if (on) {
        big--;
        boxes.push([x, y, p.w]);
        p.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
      }
    }
    show(p, on);
  }
};
// Streets and the second level of places. What is on screen already goes first, so that names do not flicker
const close = (boxes, free, bord) => {
  const cam = s.cam.position,
    W = innerWidth,
    H = innerHeight,
    small = Math.min(W, H) < 600,
    near = now.d < 300 && !flying ? 900 : 1e9,
    px = v => [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H];
  const hit = (x, y, w, h = 26) =>
    boxes.some(b => Math.abs(b[0] - x) < (b[2] + w) / 2 + 8 && Math.abs(b[1] - y) < Math.max(h, b[3] || 34));
  if (!bord) districts(boxes, free, false);
  let left = small ? 6 : 14;
  const L = [];
  for (const p of NEAR) {
    const d = p.v.distanceTo(cam);
    if (d < Math.min(p.far, near)) L.push([p, d * (p.rank < 2 ? 0.6 : 1) * (p.on ? 0.8 : 1)]);
    else show(p, false);
  }
  for (const [p] of L.sort((a, b) => a[1] - b[1])) {
    q.copy(p.v).project(s.cam);
    const [x, y0] = px(q),
      y = y0 - 8,
      on = left > 0 && q.z < 1 && free(x, y, p.w) && !hit(x, y, p.w, small ? 44 : 34) && clear(p.v.x, p.v.y, p.v.z, 30);
    show(p, on);
    if (on) {
      left--;
      boxes.push([x, y, p.w]);
      p.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
    }
  }
  let room = small ? 6 : 16;
  for (const w of STREETS) {
    let C = null;
    for (const t of w.tags) {
      let ok = null;
      if (room > 0) {
        C ??= w.pts
          .map(p => [p, Math.hypot(p.x - cam.x, p.y - cam.y, p.z - cam.z)])
          .filter(c => c[1] < Math.min(w.far, near));
        const other = t !== w.tags[0] && w.tags[0].now,
          l = [];
        for (const [p, d] of C) {
          if (other && Math.hypot(p.x - other.x, p.z - other.z) < 1200) continue;
          q.set(p.x, p.y, p.z).project(s.cam);
          if (q.z > 1 || Math.abs(q.x) > 1 || Math.abs(q.y) > 1) continue;
          const [x, y] = px(q);
          if (other && Math.hypot(x - w.at[0], y - w.at[1]) < 350) continue;
          q.set(p.x - p.dx, p.y, p.z - p.dz).project(s.cam);
          if (q.z > 1) continue;
          const a = px(q);
          q.set(p.x + p.dx, p.y, p.z + p.dz).project(s.cam);
          if (q.z > 1) continue;
          const b = px(q);
          let X = b[0] - a[0],
            Y = b[1] - a[1];
          const n = Math.hypot(X, Y);
          // Too small on screen: 120 m of street must be a fair part of the length of the name
          if (n < t.w / (w.rank < 2 ? 7 : 4)) continue;
          if (X < 0 || (X < 1e-3 && Y > 0)) {
            X = -X;
            Y = -Y;
          }
          l.push({
            p,
            x,
            y,
            X: X / n,
            Y: Y / n,
            k: d * (t.now === p ? 0.5 : 1) * (1 + Math.abs(Y / n) * 0.8) * (1 + Math.hypot(x / W - 0.5, y / H - 0.5)),
          });
        }
        l.sort((a, b) => a.k - b.k);
        let tries = 6;
        for (const c of l) {
          const n = Math.max(1, Math.round(t.w / 22)),
            B = [];
          for (let i = 0; i <= n; i++) {
            const o = (i / n - 0.5) * t.w;
            B.push([c.x + c.X * o, c.y + c.Y * o + 10, 22, 24]);
          }
          if (!B.every(b => free(...b) && !hit(...b))) continue;
          if (!tries--) break;
          if (!clear(c.p.x, c.p.y, c.p.z, 28)) continue;
          ok = c;
          boxes.push(...B);
          break;
        }
      }
      t.now = ok?.p;
      show(t, !!ok);
      if (ok) {
        if (t === w.tags[0]) w.at = [ok.x, ok.y];
        room--;
        t.el.style.transform = `translate(${ok.x}px,${ok.y}px) translate(-50%,-50%) rotate(${Math.atan2(ok.Y, ok.X)}rad)`;
      }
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
  if (flying || trip) s.step(trip?.b, false);
  if (flying) {
    const u = clamp((t - t0) / DUR, 0, 1);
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
    if (u < 1) now.y = Math.max(now.y, over(ex, ez) + 35);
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
    if (s.step(null, m < 0.2 && !drag.size)) dirty = true;
    if (m > 0.2 || dirty || s.lanes?.fresh()) {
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
