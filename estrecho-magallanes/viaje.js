import { flyover } from '../portada/vuelos.js';
// The historical voyages: a line on the map, a name that moves along it, and a panel with the story of each stop. Texts and views in viajes.mjs, lines from viajes.py
// The camera is main.js's. travel(view, done, step) takes it to a view: step(e) goes from 0 to 1 on the way. closed(): the panel was closed
import { drawLines } from '../portada/linea.js';
import { VOYAGES } from './viajes.mjs';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  mix = (a, b, e) => a + (b - a) * e,
  soft = u => u * u * (3 - 2 * u),
  // Even speed, with a soft start and end
  even = (u, r = 0.2) =>
    u < r ? (u * u) / (2 * r * (1 - r)) : u > 1 - r ? 1 - (1 - u) ** 2 / (2 * r * (1 - r)) : (u - r / 2) / (1 - r);
const ICON = {
  prev: '<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>',
  next: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
  play: '<path d="M8 5v14l11-7z" fill="currentColor"/>',
  stop: '<path d="M8.5 5.5v13M15.5 5.5v13" stroke-width="3"/>',
};
export const createVoyages = (S, { dpr, move, travel, closed, addTag }) => {
  let data, // the lines, once loaded
    on = null, // the voyage on screen
    opener,
    run = false,
    i = 0, // the stop it goes to, or is at. -1: the whole voyage from above
    s = 0, // metres along the line
    u = 1, // part of the way from the stop before
    wait = 0, // milliseconds left at the stop
    jump = null;
  const made = {},
    el = document.createElement('section'),
    add = (tag, to = el, id) => {
      const e = document.createElement(tag);
      if (id) e.className = id;
      to.append(e);
      return e;
    };
  el.id = 'viaje';
  el.hidden = true;
  el.setAttribute('aria-label', 'Viaje histórico');
  const top = add('small'),
    x = add('button', el, 'x'),
    story = add('div'),
    head = add('h2', story),
    text = add('p', story),
    end = add('div', el, 'end'),
    keys = add('div', end, 'keys'),
    from = add('span', end);
  story.setAttribute('aria-live', 'polite');
  x.textContent = '×';
  x.setAttribute('aria-label', 'Cerrar el viaje');
  const dismiss = () => {
    close();
    opener.focus();
  };
  x.onclick = dismiss;
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !on || document.querySelector('details[open], #card:not([hidden])')) return;
    dismiss();
  });
  const key = (name, icon, act) => {
    const b = add('button', keys);
    b.setAttribute('aria-label', name);
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden=true>${ICON[icon]}</svg>`;
    b.onclick = act;
    return b;
  };
  const prev = key('Lugar anterior', 'prev', () => to(i - 1)),
    play = key('Pausar', 'stop', () => (run || jump?.run ? pause() : resume())),
    next = key('Lugar siguiente', 'next', () => to(i + 1));
  document.body.append(el);

  const last = () => on.V.stops.length - 1,
    total = () => on.at[on.at.length - 1];
  const show = () => {
    const { V } = on,
      p = V.stops[i],
      going = run || !!jump?.run;
    top.textContent = `${V.name}, ${V.year}` + (p ? ` · ${i + 1} de ${V.stops.length}` : '');
    head.textContent = p ? p.name : 'El viaje completo';
    if (p) add('span', head).textContent = p.when;
    text.textContent = p ? p.text : 'Los botones llevan a cada lugar.';
    if (p?.fly) {
      text.append(' ');
      const a = add('a', text, 'enter');
      a.href = flyover(p.fly).href;
      a.textContent = 'Ver de cerca ↗';
    }
    prev.disabled = i < 1;
    next.disabled = i === last();
    play.hidden = !move;
    play.setAttribute('aria-label', going ? 'Pausar' : i === last() && u === 1 ? 'Ver de nuevo' : 'Seguir');
    play.firstChild.innerHTML = ICON[going ? 'stop' : 'play'];
  };
  // Where the line is at this distance. soft: the way of the camera, which cuts the corners
  const point = (d, { line, at } = on, way = line) => {
    let a = 0,
      b = at.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (at[m] <= d) a = m;
      else b = m;
    }
    const e = clamp((d - at[a]) / (at[b] - at[a]), 0, 1);
    return [mix(way[a * 2], way[b * 2], e), mix(way[a * 2 + 1], way[b * 2 + 1], e)];
  };
  const up = (px, pz) => Math.max(0, S.height(px, pz)) + 40;
  const build = id => {
    const V = VOYAGES[id],
      { line, stops } = data[id],
      n = line.length / 2,
      at = [0],
      way = [],
      P = [],
      starts = [];
    for (let k = 1; k < n; k++)
      at.push(at[k - 1] + Math.hypot(line[k * 2] - line[k * 2 - 2], line[k * 2 + 1] - line[k * 2 - 1]));
    for (let k = 0; k < n; k++) {
      // the middle of the 12 km around it, less near the ends
      const r = Math.min(15, k, n - 1 - k);
      let ax = 0,
        az = 0;
      for (let j = k - r; j <= k + r; j++) {
        ax += line[j * 2];
        az += line[j * 2 + 1];
      }
      way.push(ax / (2 * r + 1), az / (2 * r + 1));
      // dashes of 1.2 km with 0.8 km between them
      if (k === n - 1 || (V.guess && k % 5 > 2)) continue;
      const [x0, z0, x1, z1] = line.slice(k * 2, k * 2 + 4);
      P.push(x0, up(x0, z0), z0, x1, up(x1, z1), z1);
      starts.push(at[k]);
    }
    const all = drawLines(S.S, P, [[0xddd8c8, 2, 0.95, 3]], dpr),
      done = drawLines(
        S.S,
        P,
        [
          [0x1c1406, 7, 0.5, 4],
          [0xffc94d, 4, 1, 5],
        ],
        dpr,
      );
    const ship = { name: V.who, x: line[0], z: line[1], rank: -2, far: 1e9, kind: 'ship', always: true },
      tags = V.stops.map((p, k) => {
        const [tx, tz] = point(stops[k], { line, at });
        return { name: p.name, x: tx, z: tz, rank: -1, far: 250000, kind: 'stop', open: () => to(k) };
      });
    for (const m of [ship, ...tags]) addTag(m);
    return { id, V, line, way, at, stops, P, starts, all, done, ship, tags };
  };
  // Moves the ship, and paints the line up to it
  const set = d => {
    s = d;
    const { P, starts, done, ship, V, stops } = on,
      [px, pz] = point(s),
      y = up(px, pz);
    ship.spots[0].set(px, y, pz);
    const name = V.then && s > stops[V.then[0] - 1] ? V.then[1] : V.who;
    if (ship.el.firstChild.data !== name) {
      ship.el.firstChild.data = name;
      ship.w = 0;
    }
    let n = 0;
    while (n < starts.length && starts[n] < s) n++;
    const g = done[0].geometry,
      b = g.attributes.instanceStart.data;
    // the last piece ends at the ship
    if (on.cut != null) b.array.set(P.slice(on.cut * 6, on.cut * 6 + 6), on.cut * 6);
    on.cut = null;
    if (n && s - starts[n - 1] < Math.hypot(P[n * 6 - 3] - P[n * 6 - 6], P[n * 6 - 1] - P[n * 6 - 4])) {
      on.cut = n - 1;
      b.array.set([px, y, pz], n * 6 - 3);
    }
    b.needsUpdate = true;
    g.instanceCount = n;
    for (const o of done) o.visible = n > 0;
  };
  const visible = v => {
    for (const o of on.all) o.visible = v;
    for (const o of on.done) o.visible = v;
    for (const m of [on.ship, ...on.tags]) m.hide = !v;
    el.hidden = !v;
    document.body.classList.toggle('sailing', v);
  };
  // The view at a distance along the line: between the views of the two stops, and higher in the middle of a long way
  const view = () => {
    const { V, stops, way } = on;
    let k = 0;
    while (k < stops.length - 2 && stops[k + 1] <= s) k++;
    const a = V.stops[k],
      b = V.stops[k + 1],
      l = stops[k + 1] - stops[k],
      f = clamp((s - stops[k]) / l, 0, 1),
      e = soft(f),
      high = 1 + 0.6 * clamp(l / 150000, 0, 1) * Math.sin(Math.PI * f) ** 2,
      [vx, vz] = point(s, on, way),
      turn = mix(a.a, b.a, e),
      d = mix(a.d, b.d, e) * high,
      // The ship goes over the middle of the screen, clear of the panel
      near = d * (innerHeight > innerWidth ? 0.2 : 0.1),
      vx1 = vx + Math.sin((turn * Math.PI) / 180) * near,
      vz1 = vz + Math.cos((turn * Math.PI) / 180) * near;
    return { x: vx1, z: vz1, h: -S.ground(vx1, vz1), a: turn, d, y: mix(a.y, b.y, e) * high, f: 38 };
  };
  const leg = () => clamp((on.stops[i] - on.stops[i - 1]) / 11, 5000, 20000);
  // Time to read the text, which shows from the start of the way
  const rest = ms => Math.max(2500, on.V.stops[i].text.length * 62 - ms * 0.8);
  const pause = () => {
    if (!on) return;
    if (jump) set(jump.b);
    run = false;
    jump = null;
    show();
  };
  const to = (k, go = run || !!jump?.run) => {
    k = clamp(k, 0, last());
    const a = s,
      b = on.stops[k];
    // the view on arrival
    s = b;
    const v = view();
    s = a;
    travel(
      v,
      () => {
        set(b);
        run = jump.run;
        jump = null;
        wait = rest(0);
        show();
      },
      e => set(mix(a, b, e)),
    );
    i = k;
    u = 1;
    jump = { b, run: go && move };
    show();
  };
  const resume = () => {
    if (i === last() && u === 1) {
      set(0);
      return to(0, true);
    }
    if (u === 1) return to(i, true);
    travel(view(), () => {
      run = true;
      jump = null;
    });
    jump = { b: s, run: true };
    show();
  };
  const close = () => {
    if (!on) return;
    visible(false);
    on = null;
    run = false;
    jump = null;
    closed();
  };
  return {
    get id() {
      return on?.id;
    },
    get panel() {
      return on && el;
    },
    // One of its stops has this name: the map does not show it twice
    has: name => !!on?.V.stops.some(p => p.name === name),
    pause,
    close,
    async open(id, direct, current, button) {
      if (!data) {
        const q = await fetch('data/web/viajes.json');
        if (!q.ok) throw Error('viajes.json: ' + q.status);
        data = await q.json();
      }
      if (!current()) return;
      if (on) visible(false);
      on = made[id] ??= build(id);
      opener = button;
      visible(true);
      if (!direct && document.activeElement === document.querySelector('#go summary')) x.focus();
      from.textContent = on.V.note + ' ';
      const a = add('a', from);
      a.textContent = on.V.link[0];
      a.href = on.V.link[1];
      a.target = '_blank';
      a.rel = 'noopener';
      run = false;
      jump = null;
      u = 1;
      if (move && !direct) {
        set(0);
        to(0, true);
      } else {
        i = -1;
        set(total());
        show();
      }
    },
    // The next frame: the view, or nothing when it is paused
    frame(dt) {
      if (!on || !run) return;
      if (wait > 0) {
        wait -= dt;
        return view();
      }
      if (u === 1) {
        if (i === last()) {
          run = false;
          show();
          return;
        }
        i++;
        u = 0;
        show();
      }
      const ms = leg();
      u = Math.min(1, u + dt / ms);
      set(mix(on.stops[i - 1], on.stops[i], even(u)));
      if (u === 1) wait = rest(ms);
      return view();
    },
  };
};
