// The controls of a flyover, shared by all: mouse, touch, wheel, keyboard and the buttons at the bottom right. Styles in controles.css, the help and the card of the first visit in ayuda.js.
// How the camera moves, and its limits, stay in each page:
//   state()        { now, goal }: the view on screen and the one it is heading for
//   free()         stops the flight or the trip
//   hold           what keeps the ground under the cursor: plane() in agarre.js, or sphere() in chile/agarre.js
//   move(r, f)     moves to the right and forward, as a part of the distance to the point looked at
//   turn(a, p)     turns the view a degrees to the right, and raises the camera p degrees
//   zoom(k)        multiplies the distance by k
//   north()        turns the view to the north
//   heading()      where the view on screen points, in degrees from north to east
//   tap(x, y, r)   optional: a click or touch on the map that was not a drag. r: how near counts, in pixels
//   hover(x, y, r) optional: the mouse moves over the map. Returns true over something to click
// Returns { playing(on, paused), busy, fresh, room }. playing: call it when the flight starts and stops. busy: something holds the map. fresh(): the view on screen moved without the goal, and needs a new picture. room(x, y, w): is a label there clear of the buttons
import { guide } from './ayuda.js';
const $ = i => document.getElementById(i),
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  svg = d => `<svg viewBox="0 0 24 24" aria-hidden=true>${d}</svg>`;
export const controls = ({ state, free, hold, move, turn, zoom, north, heading, tap, hover }) => {
  const c = $('c'),
    names = $('labels'),
    calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
    aid = guide(),
    down = new Map(); // the fingers or the button on the map, and where they are
  let mode = null, // what one finger or the mouse is doing: 'move', 'turn', or null before it has moved enough
    from = null, // where it began
    pair = null, // what two fingers are doing
    trail = [], // the last moves, for the speed at the end
    paused = false,
    glide = 0,
    moved = false; // the view on screen changed since the last picture
  const reach = e => (e.pointerType === 'mouse' ? 14 : 24),
    // Moves the goal, and what is on screen with it, so that the map does not lag behind the finger
    direct = (f, zoomed) => {
      const before = { ...state().goal };
      f();
      hold.follow(before, zoomed);
      moved = true;
    },
    // Stops everything where it is on screen now
    rest = () => {
      free();
      const { now, goal } = state();
      Object.assign(goal, now);
    };
  // After a quick drag the map goes on for a moment
  const stop = () => {
    if (!glide) return;
    cancelAnimationFrame(glide);
    glide = 0;
    hold.drop();
  };
  const slide = (x, y, vx, vy) => {
    let t0 = performance.now();
    const step = t => {
      const dt = clamp(t - t0, 0, 50),
        k = Math.exp(-dt / 200);
      t0 = t;
      x += vx * dt;
      y += vy * dt;
      vx *= k;
      vy *= k;
      direct(() => hold.drag(x, y));
      if (Math.hypot(vx, vy) > 0.02) glide = requestAnimationFrame(step);
      else stop();
    };
    glide = requestAnimationFrame(step);
  };
  for (const e of ['pointerdown', 'keydown', 'wheel']) addEventListener(e, stop, { capture: true, passive: true });
  const turning = e => e.shiftKey || e.ctrlKey || e.buttons & 6;
  const begin = (e, m) => {
    if (mode === 'move') hold.drop();
    mode = m;
    trail = [];
    if (m === 'move') hold.grab(e.clientX, e.clientY);
  };
  // Two fingers begin undecided. Both up or down together: tilt. Anything else: move, zoom and turn round the point between them
  const couple = () => {
    if (mode === 'move') hold.drop();
    mode = null;
    const [a, b] = [...down.values()];
    pair = { a, b, mode: null, turned: 0, free: false };
  };
  const two = type => {
    const [a, b] = [...down.values()],
      mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
      d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1,
      t = Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (!pair.mode) {
      const u = [a[0] - pair.a[0], a[1] - pair.a[1]],
        v = [b[0] - pair.b[0], b[1] - pair.b[1]],
        [m, n] = [Math.hypot(...u), Math.hypot(...v)].sort((p, q) => p - q);
      // One finger always moves first: wait a little for the other
      if (n < 10 || (m < 4 && n < 24)) return;
      const up = w => Math.abs(w[1]) > Math.abs(w[0]);
      pair.mode = m >= 4 && up(u) && up(v) && u[1] * v[1] > 0 ? 'tilt' : 'pinch';
      if (pair.mode === 'pinch') hold.grab(...mid);
      aid.type(type);
      // The turn so far counts too
      Object.assign(pair, { mid, d, d0: d, t: Math.atan2(pair.b[1] - pair.a[1], pair.b[0] - pair.a[0]) });
      return;
    } else if (pair.mode === 'tilt') {
      turn(0, (mid[1] - pair.mid[1]) * 0.22);
      aid.used('turn');
    } else {
      let w = ((t - pair.t + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
      // A pinch always turns a bit. It counts from about 20 pixels round the middle
      if (!pair.free) {
        pair.turned += w;
        const room = Math.min(0.5, 40 / d);
        if (Math.abs(pair.turned) > room) {
          pair.free = true;
          w = pair.turned - Math.sign(pair.turned) * room;
        } else w = 0;
      }
      direct(() => {
        zoom(pair.d / d);
        if (w) turn((-w * 180) / Math.PI, 0);
        hold.drag(...mid, true);
      }, true);
      if (Math.abs(Math.log(d / pair.d0)) > 0.12) aid.used('zoom');
      if (pair.free) aid.used('turn');
    }
    Object.assign(pair, { mid, d, t });
  };
  const press = e => {
    // A name on the map is a button, and it can also begin a drag
    const name = e.currentTarget === names;
    if (name && e.button) return;
    if (!name) {
      c.setPointerCapture(e.pointerId);
      // A tap without a drag can close a card without leaving a paused flight.
      if (!paused) rest();
    }
    down.set(e.pointerId, [e.clientX, e.clientY]);
    if (down.size === 1) {
      from = { x: e.clientX, y: e.clientY, tap: !e.button && !e.ctrlKey && !name, name };
      mode = null;
    } else if (down.size === 2) {
      from = null;
      for (const i of down.keys()) c.setPointerCapture(i);
      rest();
      couple();
    }
  };
  const drag = e => {
    const l = down.get(e.pointerId);
    if (!l) {
      if (hover && e.currentTarget === c && e.pointerType === 'mouse')
        c.style.cursor = hover(e.clientX, e.clientY, reach(e)) ? 'pointer' : '';
      return;
    }
    const x = e.clientX,
      y = e.clientY;
    if (down.size > 2) return;
    down.set(e.pointerId, [x, y]);
    if (pair) return two(e.pointerType);
    const m = turning(e) ? 'turn' : 'move';
    if (!mode) {
      if (Math.hypot(x - from.x, y - from.y) < (e.pointerType === 'mouse' ? 4 : 8)) return;
      if (from.name) c.setPointerCapture(e.pointerId);
      if (from.name || paused) rest();
      from.tap = false;
      from.moved = true;
      c.style.cursor = '';
      aid.type(e.pointerType);
    }
    if (mode !== m) return begin(e, m);
    if (m === 'turn') turn((x - l[0]) * 0.23, (y - l[1]) * 0.16);
    else {
      direct(() => hold.drag(x, y));
      trail.push([e.timeStamp, x, y]);
      while (trail.length > 2 && e.timeStamp - trail[0][0] > 90) trail.shift();
    }
    aid.used(m);
  };
  const lift = e => {
    if (!down.delete(e.pointerId)) return;
    if (from?.tap && e.type === 'pointerup') tap?.(from.x, from.y, reach(e));
    // One of two fingers is gone, and the other goes on
    if (pair) {
      if (down.size > 1) return;
      if (pair.mode === 'pinch') hold.drop();
      pair = mode = null;
      const [l] = down.values();
      from = l ? { x: l[0], y: l[1] } : null;
      return;
    }
    if (mode === 'move') {
      const a = trail[0],
        b = trail[trail.length - 1],
        dt = a ? b[0] - a[0] : 0;
      if (!calm && e.type === 'pointerup' && dt > 15 && e.timeStamp - b[0] < 50) {
        const [vx, vy] = [(b[1] - a[1]) / dt, (b[2] - a[2]) / dt],
          v = Math.hypot(vx, vy),
          k = Math.min(1, 2.5 / (v || 1));
        if (v > 0.1) slide(b[1], b[2], vx * k, vy * k);
      }
      if (!glide) hold.drop();
    }
    mode = null;
  };
  let still = 0,
    spot = null;
  const wheel = e => {
    e.preventDefault();
    const [x, y] = [e.clientX, e.clientY];
    free();
    // Toward the cursor. One turn of the wheel holds the same point all the way
    if (!spot || Math.hypot(x - spot.x, y - spot.y) > 4) spot = { x, y, on: hold.grab(x, y) };
    // A pinch on a trackpad comes as a wheel with Ctrl, in smaller steps
    zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1) * (e.ctrlKey ? 5 : 1), -80, 80) * 0.0017));
    if (spot.on) hold.drag(x, y, true);
    aid.used('zoom');
    clearTimeout(still);
    still = setTimeout(() => {
      if (spot.on && !down.size) hold.drop();
      spot = null;
    }, 220);
  };
  for (const e of [c, names]) {
    e.addEventListener('pointerdown', press);
    e.addEventListener('pointermove', drag);
    e.addEventListener('pointerup', lift);
    e.addEventListener('pointercancel', lift);
    e.addEventListener('wheel', wheel, { passive: false });
    e.addEventListener('contextmenu', e => e.preventDefault());
  }
  names.addEventListener('dragstart', e => e.preventDefault());
  // A drag that began on a name does not open it
  names.addEventListener(
    'click',
    e => {
      if (!from?.moved || !e.detail) return;
      e.preventDefault();
      e.stopPropagation();
    },
    true,
  );
  // The arrows, on the keyboard and on screen, move the camera round what it looks at
  const act = {
    left: k => turn(5 * k, 0),
    right: k => turn(-5 * k, 0),
    up: k => turn(0, 4 * k),
    down: k => turn(0, -4 * k),
    in: k => zoom(Math.exp(-0.12 * k)),
    out: k => zoom(Math.exp(0.12 * k)),
  };
  const kind = i => (i === 'in' || i === 'out' ? 'zoom' : 'turn');
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.length > 1 ? e.key : e.key.toLowerCase(),
      go = { w: [0, 1], s: [0, -1], a: [-1, 0], d: [1, 0] }[k],
      i = {
        ArrowLeft: 'left',
        ArrowRight: 'right',
        ArrowUp: 'up',
        ArrowDown: 'down',
        '+': 'in',
        '=': 'in',
        '-': 'out',
      }[k];
    if (go) move(go[0] * 0.06, go[1] * 0.06);
    else if (i) act[i](1);
    else return;
    aid.used(go ? 'move' : kind(i));
  });
  // The buttons. Held down, they go on
  const pad = document.createElement('div');
  pad.id = 'pad';
  pad.innerHTML =
    `<div role=group aria-label="Acercar y alejar" class=stack><button data-do=in aria-label="Acercar">${svg('<path d="M12 5v14M5 12h14"/>')}</button><button data-do=out aria-label="Alejar">${svg('<path d="M5 12h14"/>')}</button></div>` +
    `<div role=group aria-label="Girar e inclinar" class=dial><button data-do=up aria-label="Mirar más desde arriba">${svg('<path d="m6 15 6-6 6 6"/>')}</button><button data-do=left aria-label="Girar hacia la izquierda">${svg('<path d="M6.5 5v5h5M6.9 9.6A7 7 0 1 1 5.6 15"/>')}</button>` +
    `<button id=north aria-label="Volver al norte"><svg viewBox="0 0 24 24" aria-hidden=true><path class=n d="M12 2.5 16 12H8z"/><path class=s d="M12 21.5 8 12h8z"/></svg></button>` +
    `<button data-do=right aria-label="Girar hacia la derecha">${svg('<path d="M17.5 5v5h-5M17.1 9.6A7 7 0 1 0 18.4 15"/>')}</button><button data-do=down aria-label="Mirar más hacia el horizonte">${svg('<path d="m6 9 6 6 6-6"/>')}</button></div>`;
  $('ui').after(pad);
  for (const b of pad.querySelectorAll('[data-do]')) {
    const i = b.dataset.do;
    let on = 0,
      t0 = 0;
    const step = () => {
        act[i](1);
        aid.used(kind(i));
      },
      run = t => {
        // One step at once, and after a moment without a break
        if (t - on > 300) act[i](clamp(t - t0, 0, 50) / 110);
        t0 = t;
        if (on) id = requestAnimationFrame(run);
      },
      end = () => {
        on = 0;
        cancelAnimationFrame(id);
      };
    let id = 0;
    b.onpointerdown = e => {
      if (e.button) return;
      b.setPointerCapture(e.pointerId);
      step();
      cancelAnimationFrame(id);
      on = t0 = performance.now();
      id = requestAnimationFrame(run);
    };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = end;
    b.oncontextmenu = e => e.preventDefault();
    // Screen readers press without a pointer
    b.onclick = e => {
      if (!e.detail) step();
    };
    // Held keys repeat by themselves, but Space would only press once
    b.onkeydown = e => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      step();
    };
    b.onkeyup = e => {
      if (e.key === ' ') e.preventDefault();
    };
  }
  $('north').onclick = () => {
    north();
    aid.used('turn');
  };
  const needle = $('north').firstChild;
  let shown = null;
  (function point() {
    requestAnimationFrame(point);
    const a = Math.round(heading() * 2) / 2;
    if (a !== shown) needle.style.transform = `rotate(${-(shown = a)}deg)`;
  })();
  // Close the menus and the help with Escape or a click elsewhere
  for (const m of document.querySelectorAll('body details')) {
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && m.open) {
        m.open = false;
        m.firstElementChild.focus();
      }
    });
    addEventListener(
      'pointerdown',
      e => {
        if (!m.contains(e.target) && !e.target.closest?.('#src')) m.open = false;
      },
      true,
    );
  }
  let box = null;
  addEventListener('resize', () => (box = null));
  return {
    playing(on, resume = false) {
      paused = resume;
      const b = $('play');
      b.classList.toggle('on', on);
      b.setAttribute('aria-label', on ? 'Pausar el vuelo' : paused ? 'Reanudar el vuelo' : 'Ver el vuelo');
      aid.flight(on);
    },
    get busy() {
      return down.size > 0 || !!glide;
    },
    fresh() {
      const m = moved;
      moved = false;
      return m;
    },
    room(x, y, w) {
      if (!box?.width) box = pad.getBoundingClientRect();
      return !box.width || x + w / 2 < box.left - 6 || y < box.top - 4;
    },
  };
};
