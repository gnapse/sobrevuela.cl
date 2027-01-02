import * as T from 'three';
import { lite, guard, fail } from './lite.js';
import { placeCard, underCard } from './ficha.js';
import { explorer } from './lugares.js';
import { navigation } from './enlace.js';
import { flightNames, placeNames } from './firme.js';
import { opening } from './vuelo.js';
import { flight, view } from './viaje.js';
import { controls } from './controles.js';
import { plane, ease } from './agarre.js';
import { createNames } from './nombresagua.js';
import { cityStreets } from './calles.js';
import { horizon } from './horizonte.js';
import { locator } from './orientacion.js';
import { terrain } from './cuenca.js';

const $ = id => document.getElementById(id),
  rad = Math.PI / 180,
  clamp = T.MathUtils.clamp;
export async function valley(places, waters, path, { back, story = [], town }) {
  const { first, select } = navigation(places, lite),
    canvas = $('c');
  guard(canvas);
  let scene;
  try {
    scene = await terrain(canvas, lite, town);
  } catch (e) {
    fail(e);
    throw e;
  }
  const { cam, ground, bounds } = scene,
    intro = opening(path.at(-1)[0] * 1000, first),
    motion = () => !matchMedia('(prefers-reduced-motion:reduce)').matches,
    tall = () => innerHeight > innerWidth,
    at = ({ x, z, h = 0, a, d, y, f = 48 }) => ({ x, z, h, a: a * rad, d, y, f: tall() ? f + 12 : f }),
    eye = o => [o.x + Math.sin(o.a) * o.d, o.y, o.z + Math.cos(o.a) * o.d],
    lim = o => {
      // Leave enough room for the eye to orbit, even at the eastern end of El Yeso.
      const near = places.some(p => p.close && Math.hypot(o.x - p.x, o.z - p.z) < 850);
      o.d = clamp(o.d, near ? 110 : 850, 10000);
      const margin = o.d + 500;
      o.x = clamp(
        o.x,
        Math.max(places[0].x, places[0].x - 4200 - Math.sin(o.a) * o.d, bounds[0] + margin),
        bounds[2] - margin,
      );
      o.z = clamp(o.z, bounds[1] + margin, bounds[3] - margin);
      const [x, , z] = eye(o),
        g = ground(o.x, o.z);
      o.y = Math.max(ground(x, z) + (near ? 45 : 180), clamp(o.y, g + o.d * 0.18, g + o.d * 2.6));
      return o;
    };
  // Interpolate the aim, bearing and absolute altitude independently to glide over bends.
  const caption = $('story');
  const aims = new T.CatmullRomCurve3(
    path.map(([, x, z, , a, d, h]) => new T.Vector3(a, d, ground(x, z) + h)),
    false,
    'catmullrom',
    0.38,
  );
  const route = new T.CatmullRomCurve3(
    path.map(([, x, z, y]) => new T.Vector3(x, y, z)),
    false,
    'catmullrom',
    0.45,
  );
  function along(t) {
    const sec = t * path.at(-1)[0],
      i = Math.max(
        0,
        path.findLastIndex(([time]) => time < sec),
      ),
      u = (sec - path[i][0]) / (path[i + 1][0] - path[i][0]),
      k = (i + u) / (path.length - 1),
      { x, y, z } = route.getPoint(k),
      aim = aims.getPoint(k);
    return at({
      x,
      z,
      y,
      a: aim.x,
      d: aim.y,
      h: Math.max(Math.min(40, aim.y * 0.044), aim.z - ground(x, z)),
      f: 52 - 3 * k,
    });
  }
  let now = first ? at(first) : along(0),
    goal = { ...now },
    dirty = true,
    trip,
    chosen = first;
  const card = placeCard(() => (dirty = true)),
    mark = explorer(places, go);
  function free() {
    if (intro.active || trip) {
      if (caption) caption.hidden = true;
      intro.stop();
      trip = null;
      goal = lim({ ...now });
      goal.h = Math.min(70, goal.d * 0.02);
      hands.playing(false);
      dirty = true;
    }
  }
  function go(p) {
    free();
    select(p);
    card.close();
    chosen = p;
    mark(p.id);
    const end = at(p);
    trip = { ...flight(now, end, ground), start: performance.now(), end };
  }
  const state = () => ({ now, goal }),
    hands = controls({
      state,
      free,
      tap: card.close,
      hold: plane({ state, ground, lim, steep: true }),
      move(r, f) {
        free();
        const sn = Math.sin(goal.a),
          cs = Math.cos(goal.a),
          g = ground(goal.x, goal.z);
        goal.x += (cs * r - sn * f) * goal.d;
        goal.z += (-sn * r - cs * f) * goal.d;
        goal.y += ground(goal.x, goal.z) - g;
        lim(goal);
      },
      turn(a, p) {
        free();
        goal.a -= a * rad;
        goal.y += p * goal.d * 0.014;
        lim(goal);
      },
      zoom(k) {
        free();
        const g = ground(goal.x, goal.z);
        goal.d *= k;
        goal.y = g + (goal.y - g) * k;
        lim(goal);
      },
      north() {
        free();
        goal.a = Math.round(goal.a / (2 * Math.PI)) * 2 * Math.PI;
        lim(goal);
      },
      heading: () => -now.a / rad,
    });
  intro.connect(hands, () => {
    select();
    card.close();
    trip = null;
    chosen = null;
    mark();
  });
  for (const p of places) {
    const el = (p.el = document.createElement('span'));
    el.className = 'go';
    el.textContent = p.name;
    if (p.summit) {
      el.classList.add('summit');
      const tag = document.createElement('small');
      tag.textContent = p.elevation.toLocaleString('es-CL', { useGrouping: 'always' }) + ' m';
      el.append(tag);
    }
    el.onclick = () => go(p);
    $('labels').append(el);
    p.v = new T.Vector3(p.x, ground(p.x, p.z) + Math.min(p.h, 35), p.z);
  }
  const { info } = scene;
  const guide = locator(info, ground),
    streets = cityStreets(scene, info.streets);
  const marks = [];
  function label(name, x, z, far, ele, kind) {
    const el = document.createElement('span');
    el.className = kind;
    el.textContent = name;
    if (ele) {
      const tag = document.createElement('small');
      tag.textContent = Number(ele).toLocaleString('es-CL', { useGrouping: 'always' }) + ' m';
      el.append(tag);
    }
    $('labels').append(el);
    marks.push({ el, kind, far, v: new T.Vector3(x, ground(x, z) + (ele ? 18 : kind === 'road' ? 6 : 9), z) });
  }
  for (const [name, x, z, far, ele] of info.labels)
    if (!places.some(p => p.x === x && p.z === z)) label(name, x, z, far, ele, ele ? 'summit' : 'mark');
  for (const [ref, lines] of Object.entries(info.roads)) {
    const anchors = [];
    for (const line of lines)
      for (const [x, z] of line) {
        if (anchors.every(([a, b]) => Math.hypot(x - a, z - b) > (info.tunnels ? 3100 : 5000))) {
          label(ref, x, z, 6800, null, 'road');
          anchors.push([x, z]);
        }
      }
  }
  const rivers = createNames(waters, $('labels'), scene);
  const visibility = flightNames(() => intro.playing || !!trip),
    q = new T.Vector3();
  const compass = horizon(scene, visibility);
  const [sx, sz] = info.origin ?? info.santiago;
  const city = horizon(scene, visibility, [
    { name: info.city ?? 'Santiago', city: true, a: Math.atan2(sx - places[0].x, places[0].z - sz) / rad },
  ]);
  new ResizeObserver(() => (dirty = true)).observe(guide.panel);
  let peaks = true;
  for (const id of ['roads', 'border', 'peaks', 'guide']) {
    const button = $(id);
    button.onclick = () => {
      const on = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', on);
      if (id === 'guide') guide.panel.hidden = !on;
      else if (id === 'peaks') peaks = on;
      else scene[id].visible = on;
      dirty = true;
    };
  }
  $('layers').hidden = false;
  function labels() {
    if ($('labels').hidden) return;
    visibility.begin();
    const put = [],
      box = card.bounds(),
      bar = $('top').getBoundingClientRect(),
      map = guide.panel.getBoundingClientRect(),
      under = (x, y, w) =>
        (x - w / 2 < bar.right + 5 && y < bar.bottom + 36) ||
        (map.width &&
          x + w / 2 > map.left - 5 &&
          x - w / 2 < map.right + 5 &&
          y > map.top - 5 &&
          y < map.bottom + 44) ||
        (caption && !caption.hidden && y > caption.offsetTop - 10) ||
        underCard(box, x, y, w) ||
        !hands.room(x, y, w);
    for (const p of places) {
      q.copy(p.v).project(cam);
      const x = ((q.x + 1) * innerWidth) / 2,
        y = ((1 - q.y) * innerHeight) / 2 - 16,
        w = (p.w = p.el.offsetWidth);
      if (
        q.z < 1 &&
        Math.min(x, innerWidth - x) > w / 2 + 6 &&
        y > 44 &&
        y < innerHeight - 40 &&
        !under(x, y, w) &&
        (!p.summit || peaks) &&
        !(
          p.close &&
          chosen?.close &&
          chosen !== p &&
          Math.hypot(p.x - chosen.x, p.z - chosen.z) < 60 &&
          Math.hypot(now.x - chosen.x, now.z - chosen.z) < 100
        ) &&
        p.v.distanceTo(cam.position) < (p.far ?? 21000) &&
        visibility.clear(p, scene.seen(p.x, p.v.y, p.z))
      )
        put.push([p, x, y]);
      else visibility.show(p, false);
    }
    const boxes = [];
    placeNames(
      put.sort((a, b) => b[2] - a[2]),
      boxes,
      visibility.show,
      chosen,
    );
    const moving = intro.playing || !!trip;
    for (const m of marks) {
      const { v, el, kind, far } = m;
      q.copy(v).project(cam);
      const x = ((1 + q.x) * innerWidth) / 2,
        y = ((1 - q.y) * innerHeight) / 2 - 16,
        w = (m.w ||= el.offsetWidth);
      const ok =
        (kind !== 'road' || scene.roads.visible) &&
        (kind !== 'summit' || peaks) &&
        q.z < 1 &&
        Math.min(x, innerWidth - x) > w / 2 + 7 &&
        y > 58 &&
        y < innerHeight - 50 &&
        v.distanceTo(cam.position) < far &&
        !under(x, y, w) &&
        !boxes.some(([a, b, width]) => Math.abs(x - a) < (w + width) / 2 + 9 && Math.abs(y - b) < 45) &&
        visibility.clear(m, scene.seen(v.x, v.y, v.z));
      visibility.show(m, !!ok, x, y);
      if (ok) {
        el.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-100%)';
        boxes.push([x, y, w, 32]);
      }
    }
    rivers(boxes, (x, y, w) => x > 12 && x < innerWidth - 12 && y > 86 && y < innerHeight - 80 && !under(x, y, w));
    streets(boxes, under, now.d, moving || !scene.roads.visible);
    if (Math.hypot(now.x - places[0].x, now.z - places[0].z) < 7000) city(boxes, under);
    else city(boxes, () => true);
    compass(boxes, under);
  }
  for (const id of ['lab', 'rios'])
    $(id).onclick = () => {
      const on = $(id).getAttribute('aria-pressed') !== 'true';
      $(id).setAttribute('aria-pressed', on);
      if (id === 'lab') $('labels').hidden = !on;
      else scene.water.visible = on;
      dirty = true;
    };
  addEventListener('resize', () => {
    scene.resize();
    dirty = true;
  });
  for (const id of ['ui', 'cr', 'go']) $(id).hidden = false;
  function arrive(p) {
    card.arrive(p);
    if (p === places[0] && info.santiago) {
      const link = document.createElement('a');
      link.href = '../santiago/';
      link.className = 'route';
      link.textContent = 'Explorar Santiago en detalle →';
      $('card').append(link);
    }
    if (p.route) {
      const a = document.createElement('a');
      a.href = p.route[1];
      a.textContent = p.route[0];
      a.className = 'route';
      $('card').append(a);
    }
  }
  if (first) {
    mark(first.id);
    arrive(first);
  }
  function draw(t) {
    cam.position.set(...eye(now));
    cam.fov = now.f;
    cam.updateProjectionMatrix();
    cam.lookAt(now.x, ground(now.x, now.z) + now.h, now.z);
    guide.update(now, chosen);
    scene.draw(t);
    labels();
  }
  let last = 0,
    flowTime = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    const dt = Math.min(80, t - last);
    last = t;
    if (intro.active) {
      if (!intro.playing && !dirty) return;
      const u = intro.frame(t);
      now = along(u);
      goal = { ...now };
      if (story.length) {
        const [, title, body] = story.findLast(([time]) => time <= u * path.at(-1)[0]);
        if (caption.firstElementChild.textContent !== title) {
          caption.firstElementChild.textContent = title;
          caption.lastElementChild.textContent = body;
        }
        caption.hidden = $('labels').hidden;
      }
      if (u >= 1) {
        free();
        // Keep the final framing at rest, including when reduced motion skips the flight.
        goal.h = now.h;
        chosen = back ? places[0] : places.at(-1);
        mark(chosen.id);
        arrive(chosen);
      }
    } else if (trip) {
      const u = motion() ? clamp((t - trip.start) / trip.ms, 0, 1) : 1;
      now = u === 1 ? trip.end : view(trip.at(u), ground, 20000);
      goal = { ...now };
      if (u === 1) {
        trip = null;
        arrive(chosen);
      }
    } else {
      const moved = hands.fresh(),
        m = ease(now, goal, 1 - Math.exp(-dt / 85), ground);
      if (m < 0.01 && !dirty && !moved) return;
      lim(now);
    }
    if (motion() && (intro.playing || trip)) flowTime += dt;
    dirty = false;
    draw(flowTime);
  }
  window.view = {
    go: id => go(places.find(p => p.id === id)),
    get busy() {
      return !!trip || intro.playing;
    },
    get now() {
      return now;
    },
    look(p, milliseconds = 0) {
      flowTime = milliseconds;
      free();
      now = at(p);
      goal = { ...now };
      dirty = true;
    },
  };
  $('load').className = 'off';
  requestAnimationFrame(frame);
}
