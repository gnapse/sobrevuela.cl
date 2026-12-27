// Draws the names of nombres.mjs over the picture: towns, islands, water, volcanoes, and north, south, east and west on the horizon. A name shows only if no hill hides its place, and never on top of another or of a button
import * as T from 'three';
const BEND = 6.7e-8, // the curve of the Earth, as in look.js
  LOW = 90, // metres over the ground: lower than this no name shows, so that nothing covers the churches
  TOP = 40;
// s: the scene. open(m): what a touch on a name does. room(x, y, w): is it clear of the buttons
export const createNames = (s, marks, signs, { open, room }) => {
  const box = document.getElementById('labels'),
    bar = document.getElementById('top'),
    q = new T.Vector3(),
    all = [];
  let n = 0;
  const add = m => {
    const el = document.createElement('span');
    el.className = m.kind + (m.go || m.card ? ' go' : '');
    el.textContent = m.name;
    el.style.visibility = 'hidden';
    const o = { ...m, el, v: new T.Vector3(m.x, s.ground(m.x, m.z) + (m.up ?? 0), m.z), ok: false, i: all.length };
    if (m.km) el.append((o.small = document.createElement('small')));
    if (m.go || m.card) {
      el.tabIndex = -1;
      el.setAttribute('role', 'button');
      el.onclick = () => open(m);
    }
    box.append(el);
    all.push(o);
    all.sort((a, b) => a.rank - b.rank);
    return o;
  };
  marks.forEach(add);
  const winds = signs.map(g => {
    const el = document.createElement('span'),
      b = document.createElement('b'),
      a = (g.a * Math.PI) / 180;
    b.textContent = g.name;
    el.className = 'sign';
    el.append(b);
    box.append(el);
    return { el, at: new T.Vector3(Math.sin(a), 0, -Math.cos(a)) };
  });
  // Is the ground lower than the line from the camera to v all the way?
  const seen = v => {
    const p = s.cam.position,
      d = Math.hypot(v.x - p.x, v.z - p.z),
      end = Math.max(0.9, 1 - 300 / d),
      to = v.y + 30 - d * d * BEND;
    for (let i = 1; i <= 120; i++) {
      const t = end * (i / 120) ** 1.4;
      if (s.ground(p.x + (v.x - p.x) * t, p.z + (v.z - p.z) * t) - (t * d) ** 2 * BEND > p.y + (to - p.y) * t)
        return false;
    }
    return true;
  };
  const update = () => {
    if (box.hidden) return;
    n++;
    const W = innerWidth,
      H = innerHeight,
      p = s.cam.position,
      high = p.y - s.ground(p.x, p.z) > LOW,
      B = bar.getBoundingClientRect(),
      put = [],
      clear = (x, y, w, gap) =>
        y > TOP &&
        !(x - w / 2 < B.right + 6 && y < B.bottom + 44) &&
        room(x, y, w) &&
        !put.some(b => Math.abs(b[0] - x) < (b[2] + w) / 2 + 8 && Math.abs(b[1] - y) < gap);
    for (const m of all) {
      let on = high && !m.hide;
      if (on) {
        const d = m.v.distanceTo(p);
        on = d < m.far && d > (m.near ?? 0);
        if (on) {
          q.copy(m.v).setY(m.v.y - d * d * BEND);
          q.project(s.cam);
          if (m.small) {
            const t = `a ${d < 100000 ? Math.round(d / 1000) : Math.round(d / 5000) * 5} km`;
            if (t !== m.text) m.small.textContent = m.text = t;
          }
          const w = (m.w ||= m.el.offsetWidth),
            x = ((q.x + 1) / 2) * W,
            y = ((1 - q.y) / 2) * H - 8;
          on = q.z < 1 && x > w / 2 + 4 && x < W - w / 2 - 4 && y < H - 60 && clear(x, y, w, m.small ? 40 : 34);
          // The hills are looked at in turns: all of them in one frame is too much for a phone
          if (on && (!m.was || (n + m.i) % 6 === 0)) m.ok = seen(m.v);
          m.was = on;
          on &&= m.ok;
          if (on) {
            put.push([x, y, w]);
            m.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
          }
        } else m.was = false;
      } else m.was = false;
      m.el.style.visibility = on ? '' : 'hidden';
    }
    // The points of the compass, over the other names. When the camera looks down a little they stay at the top edge
    for (const g of winds) {
      q.copy(g.at).multiplyScalar(60000).add(p);
      q.y -= 240;
      q.project(s.cam);
      const w = (g.w ||= g.el.offsetWidth),
        x = ((q.x + 1) / 2) * W,
        y0 = ((1 - q.y) / 2) * H - 22,
        base = Math.max(y0, TOP + 4),
        y =
          high && q.z < 1 && x > w / 2 + 4 && x < W - w / 2 - 4 && y0 > -H * 0.35 && y0 < H - 60
            ? [0, -34, 34, 68].map(k => base + k).find(v => clear(x, v, w, 34))
            : null;
      g.el.style.visibility = y == null ? 'hidden' : '';
      if (y == null) continue;
      put.push([x, y, w]);
      g.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
    }
  };
  return { add, update };
};
