// Holding the ground of a round Earth, for a view { lat, lon, d, a, p, f }. See portada/agarre.js
import { holder, unit } from '../portada/agarre.js';
import { R, RAD, point, axes, latlon } from './geo.mjs';
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const sphere = ({ s, state, lim }) => {
  const high = (lat, lon) => (s.height(lat, lon) * s.X.lift) / 1000;
  return holder({
    state,
    rig: v => {
      const x = axes(v.lat, v.lon),
        h = high(v.lat, v.lon),
        eye = s.camera(v),
        [sn, cs] = [Math.sin(v.a * RAD), Math.cos(v.a * RAD)],
        [k, j] = [Math.cos(v.p * RAD), Math.sin(v.p * RAD)];
      return {
        eye,
        to: point(v.lat, v.lon, h),
        up: [0, 1, 2].map(i => k * x.up[i] + j * (sn * x.east[i] + cs * x.north[i])),
        down: unit(eye.map(e => -e)),
        level: h,
        f: v.f || 40,
        slope: j / Math.max(j, k),
      };
    },
    edge: (r, level, tan) =>
      Math.asin(Math.min(1, (R + Math.min(level, r.level)) / Math.hypot(...r.eye)) * Math.cos(Math.atan(tan))),
    hit: (r, d, level) => {
      const b = dot(r.eye, d),
        t = -b - Math.sqrt(Math.max(0, b * b - dot(r.eye, r.eye) + (R + level) ** 2));
      return latlon(r.eye.map((e, i) => e + d[i] * t));
    },
    pick: (r, d) => {
      const at = s.pickAlong(d);
      if (!at) return null;
      const level = high(...at),
        eye = Math.hypot(...r.eye) - R;
      return level > eye - (eye - r.level) * 0.25 ? null : { at, level };
    },
    // Turns the Earth by the angle between the two points, and keeps the direction of the view. So north stays up when it is up
    shift: (a, b, from) => {
      const { goal } = state(),
        [p, q, t] = [point(...a), point(...b), point(goal.lat, goal.lon)].map(unit),
        n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]],
        c = dot(p, q),
        m = dot(n, t),
        x = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]];
      [goal.lat, goal.lon] = latlon(t.map((v, i) => v * c + x[i] + (n[i] * m) / (1 + c)));
      goal.d = from.d;
      goal.p = from.p;
      lim(goal);
    },
  });
};
