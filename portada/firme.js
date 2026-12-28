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
  show(m, on, t) {
    if (!on) m.due = undefined;
    else if (!m.on) {
      m.due ??= t;
      on = !moving() || t - m.due > WAIT;
    }
    if (m.on && !on) m.gone = t;
    m.on = on;
    m.el.style.visibility = on ? '' : 'hidden';
  },
});
