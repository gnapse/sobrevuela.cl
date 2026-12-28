// Names that do not blink while the camera moves. From far away, what is in front of a point changes on every frame: a roof, the edge of a hill, another name.
// ask: asks for one more frame. moving: true while the camera flies by itself. The page keeps el in each name; the rest of the fields are written here. t: milliseconds
const KEEP = 400,
  REST = 900,
  WAIT = 600;
export const firm = ({ ask, moving }) => ({
  // seen: whether the point is free now. A change counts only when it lasts
  steady(m, seen, t) {
    if (m.clear === undefined || t - m.asked > KEEP) m.clear = seen;
    if (m.clear === seen) m.same = t;
    else if (t - m.same > KEEP) m.clear = seen;
    else ask();
    m.asked = t;
    return m.clear;
  },
  // A name that went away stays away for a moment
  resting(m, t) {
    const r = t - m.gone < REST;
    if (r) ask();
    return r;
  },
  // In a flight a name also waits before it comes, so that none is there for only a few pictures
  show(m, on, t, wait = WAIT) {
    if (!on) m.due = undefined;
    else if (!m.on) {
      m.due ??= t;
      on = !moving() || t - m.due > wait;
    }
    if (m.on && !on) m.gone = t;
    m.on = on;
    m.el.style.visibility = on ? '' : 'hidden';
  },
});

// For pages that only need filtering on automatic paths. These paths already
// redraw every frame. On arrival or manual movement use the actual view at once.
export function flightNames(moving) {
  const filter = firm({ moving, ask: () => {} });
  let t;
  return {
    begin() {
      t = performance.now();
    },
    clear(m, seen) {
      return moving() ? filter.steady(m, seen, t) : seen;
    },
    show(m, on, x, y) {
      if (m.on === false && !on && m.due === undefined) return;
      let wait = 750;
      if (on && moving() && !m.on) {
        if (filter.resting(m, t)) on = false;
        // Do not introduce a name just as it leaves the screen. Estimate
        // where the anchor will be after the minimum reading time.
        if (x !== undefined && m.due !== undefined && t > m.lastAt) {
          const k = KEEP / (t - m.lastAt),
            nextX = x + (x - m.lastX) * k,
            nextY = y + (y - m.lastY) * k;
          on &&= Math.min(nextX, innerWidth - nextX) > m.w / 2 && nextY > 40 && nextY < innerHeight - 45;
          // During a fast pan a long wait would use up most of a phone's
          // width. Let the projected position decide after a short sample.
          if (Math.abs(nextX - x) > innerWidth / 5) wait = 50;
        }
        m.lastAt = t;
        m.lastX = x;
        m.lastY = y;
      }
      filter.show(m, on, t, wait);
    },
  };
}

// Keep leaders on their landmarks. The name of the open card has first
// choice when two labels compete for the same space.
export function placeNames(put, boxes, show, chosen) {
  if (chosen) {
    const i = put.findIndex(([p]) => p === chosen);
    if (i > 0) put.unshift(...put.splice(i, 1));
  }
  for (const [p, x, y] of put) {
    const fits = !boxes.some(b => Math.abs(b[0] - x) < (b[2] + p.w) / 2 + 6 && Math.abs(b[1] - y) < 30);
    show(p, fits, x, y);
    if (!fits) continue;
    p.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
    boxes.push([x, y, p.w]);
  }
}
