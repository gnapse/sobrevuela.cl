// Holding the ground: the point under the cursor or the finger stays there while the map moves. Shared by the flyovers, see controles.js.
// Near the horizon a pixel covers kilometres. So the point held is never further than FAR times the distance to the middle of the view, and a drag that starts beyond that, or on the sky, holds a nearer point instead
const RAD = Math.PI / 180,
  FAR = 3,
  START = 1.5,
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  mix = (a, x, b, y) => a.map((v, i) => v * x + b[i] * y);
export const unit = a => mix(a, 1 / Math.hypot(...a), a, 0);
// The part that every kind of ground needs. rig(o): the camera of a view o, as { eye, to (the point looked at), up, f (lens), down (to the ground), level (height of the ground there), slope (tangent of the angle that the view has with the ground, 1 at most) }
// edge(rig, level, tan): the widest angle from straight down at which the ground is still seen at that slope
// hit(rig, direction, level): where a direction meets the ground at that height. pick(rig, direction): the same on the real ground, as { at, level }, or null
// shift(from, to, first): moves the goal so that the first point comes to where the second one is
export const holder = ({ state, rig, edge, hit, pick, shift, ...more }) => {
  let held = null;
  const ray = (r, x, y) => {
      const f = unit(mix(r.to, 1, r.eye, -1)),
        s = unit(cross(f, r.up)),
        k = Math.tan((r.f * RAD) / 2);
      return unit(
        mix(
          mix(f, 1, s, k * (innerWidth / innerHeight) * ((x / innerWidth) * 2 - 1)),
          1,
          cross(s, f),
          k * (1 - (y / innerHeight) * 2),
        ),
      );
    },
    angle = (r, d) => Math.acos(Math.min(1, Math.max(-1, dot(d, r.down)))),
    // A direction too near the horizon comes down to the limit
    limit = (r, d, level) => {
      const max = edge(r, level, r.slope / FAR);
      if (angle(r, d) <= max) return d;
      return mix(r.down, Math.cos(max), unit(mix(d, 1, r.down, -dot(d, r.down))), Math.sin(max));
    };
  return {
    // Takes the point under x, y. Returns false if it had to take a nearer one
    grab(x, y) {
      const { now, goal } = state(),
        seen = rig(now),
        r = rig(goal),
        d = ray(seen, x, y),
        p = pick(seen, d);
      if (p && angle(r, d) <= edge(r, p.level, r.slope / FAR)) {
        held = { ...p, dx: 0, dy: 0, from: { ...goal } };
        return true;
      }
      // Go from the cursor to the middle of the view, or to the bottom if the view looks up, until the ground is near enough
      const max = edge(r, r.level, r.slope / START),
        ok = (a, b) => angle(r, ray(r, a, b)) <= max,
        [mx, my] = ok(innerWidth / 2, innerHeight / 2)
          ? [innerWidth / 2, innerHeight / 2]
          : [innerWidth / 2, innerHeight];
      let a = 0,
        b = 1;
      for (let i = 0; i < 12; i++) {
        const m = (a + b) / 2;
        if (ok(x + (mx - x) * m, y + (my - y) * m)) b = m;
        else a = m;
      }
      const dx = (mx - x) * b,
        dy = (my - y) * b;
      held = {
        level: r.level,
        at: hit(r, limit(r, ray(r, x + dx, y + dy), r.level), r.level),
        dx,
        dy,
        from: { ...goal },
      };
      return false;
    },
    // Moves the goal so that the held point is under x, y. fresh: the view has zoomed or turned since the last time
    drag(x, y, fresh) {
      if (!held) return;
      if (fresh) held.from = { ...state().goal };
      for (let i = 0; i < 5; i++) {
        const r = rig(state().goal),
          d = limit(r, ray(r, x + held.dx, y + held.dy), held.level);
        shift(hit(r, d, held.level), held.at, held.from);
      }
    },
    // What is on screen follows the goal at once, by the same step. y, the height of the camera, only when it zooms: over roofs and hills it changes in jumps
    follow(before, zoomed) {
      const { now, goal } = state();
      for (const k in goal) if (zoomed || (k !== 'y' && k !== 'd')) now[k] += goal[k] - before[k];
    },
    drop() {},
    ...more,
  };
};
// Ground on a flat plane, for a view { x, z, h, a, d, y, f }: a point h metres over the ground, and a camera at height y, at a distance d in the direction a. x to the east, z to the south
// state(): { now, goal }. ground(x, z): what h counts from. surface(x, z): what the cursor touches, such as roofs. lim: keeps a view within the limits of the page
export const plane = ({ state, ground, surface = ground, lim }) => {
  const over = o => ground(o.x, o.z) + o.h,
    rig = o => {
      const to = [o.x, over(o), o.z],
        eye = [o.x + Math.sin(o.a) * o.d, o.y, o.z + Math.cos(o.a) * o.d],
        level = Math.min(ground(o.x, o.z), o.y - 5),
        H = o.y - level;
      return {
        eye,
        to,
        level,
        f: o.f,
        up: [0, 1, 0],
        down: [0, -1, 0],
        slope: H / Math.max(H, o.d),
        far: Math.hypot(H, o.d),
      };
    };
  // Along a direction until it goes under the surface
  const march = (r, d, far) => {
    const n = 240,
      under = t => r.eye[1] + d[1] * t <= surface(r.eye[0] + d[0] * t, r.eye[2] + d[2] * t);
    for (let i = 1; i <= n; i++)
      if (under((far * i) / n)) {
        let a = (far * (i - 1)) / n,
          b = (far * i) / n;
        for (let k = 0; k < 10; k++) {
          const m = (a + b) / 2;
          if (under(m)) b = m;
          else a = m;
        }
        return b;
      }
    return null;
  };
  return holder({
    state,
    rig,
    edge: (r, level, tan) => Math.PI / 2 - Math.atan(tan),
    hit: (r, d, level) => {
      const t = (level - r.eye[1]) / d[1];
      return [r.eye[0] + d[0] * t, r.eye[2] + d[2] * t];
    },
    pick: (r, d) => {
      const t = march(r, d, r.far * (FAR + 0.5));
      if (!t) return null;
      const p = mix(r.eye, 1, d, t);
      // Not a roof or a hill as high as the camera
      return p[1] > r.eye[1] - (r.eye[1] - r.level) * 0.25 ? null : { at: [p[0], p[2]], level: p[1] };
    },
    // The height of the camera and of the point looked at stay the same, whatever the ground does under them
    shift: (a, b, from) => {
      const { goal: o } = state(),
        top = over(from);
      o.x += b[0] - a[0];
      o.z += b[1] - a[1];
      o.y = from.y;
      o.d = from.d;
      lim(o);
      o.h = top - ground(o.x, o.z);
    },
    follow: (before, zoomed) => {
      const { now, goal } = state(),
        top = over(now) + over(goal) - over(before);
      for (const k in goal) if (zoomed || (k !== 'y' && k !== 'd')) now[k] += goal[k] - before[k];
      now.h = top - ground(now.x, now.z);
    },
    // After a drag, the point looked at goes back to the surface, along the line of sight, so that zooming and turning have it as their centre. The picture does not change
    drop: () => {
      const { now, goal } = state(),
        r = rig(goal),
        l = Math.hypot(goal.d, r.to[1] - r.eye[1]),
        t = march(r, unit(mix(r.to, 1, r.eye, -1)), l * 3);
      if (!t) return;
      const slide = (o, k) => {
          const y = o.y + (over(o) - o.y) * k,
            s = o.d * (1 - k);
          const q = { ...o, x: o.x + Math.sin(o.a) * s, z: o.z + Math.cos(o.a) * s, d: o.d * k };
          q.h = y - ground(q.x, q.z);
          return q;
        },
        fits = q => {
          const c = lim({ ...q });
          return Math.abs(c.d - q.d) < 1 && Math.abs(c.y - q.y) < 1 && Math.hypot(c.x - q.x, c.z - q.z) < 1;
        },
        // Not nearer than the page lets the camera come
        near = slide(goal, t / l),
        k = [t / l, lim({ ...near }).d / goal.d].find(k => fits(slide(goal, k)));
      if (!k) return;
      Object.assign(goal, slide(goal, k));
      Object.assign(now, slide(now, k));
    },
  });
};
// One step of the way from what is on screen to the goal, for the same kind of view. The height of the point looked at goes straight there, not up and down with the ground. Returns how much is left
export const ease = (now, goal, k, ground) => {
  const top = ground(now.x, now.z) + now.h,
    to = ground(goal.x, goal.z) + goal.h;
  let m = Math.abs(to - top);
  for (const i in now) {
    if (i === 'h') continue;
    const d = goal[i] - now[i];
    now[i] += d * k;
    m += Math.abs(d) * (i === 'a' ? 1000 : 1);
  }
  now.h = top + (to - top) * k - ground(now.x, now.z);
  return m;
};
