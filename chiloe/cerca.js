// The flight between two views that are close to each other: straight, without climbing to the sky. It turns around what it looks at, and rises only as much as the roofs on its way ask for. For places further apart there is ../valle-del-elqui/viaje.js.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  soft = v => v * v * v * (v * (6 * v - 15) + 10),
  mix = (a, b, t) => a + (b - a) * t,
  FAR = 700, // metres between what the two views look at
  HIGH = 2600; // metres between the two cameras: a town seen whole, and one of its places
// a, b: views, as in places.mjs, with a in radians. ground: height of the ground. over: height of what the camera must stay above. It gives nothing when the straight way is not a good one
export const hop = (a, b, ground, over) => {
  const eye = o => [o.x + Math.sin(o.a) * o.d, o.z + Math.cos(o.a) * o.d],
    A = eye(a),
    B = eye(b),
    l = Math.hypot(A[0] - B[0], a.y - b.y, A[1] - B[1]),
    m = Math.hypot(a.x - b.x, a.z - b.z);
  if (m > FAR || l > HIGH) return null;
  const turn = Math.atan2(Math.sin(b.a - a.a), Math.cos(b.a - a.a)),
    // Heights of what each one looks at: they change evenly, whatever the ground does between them
    ha = ground(a.x, a.z) + a.h,
    hb = ground(b.x, b.z) + b.h,
    at = e => ({
      x: mix(a.x, b.x, e),
      z: mix(a.z, b.z, e),
      a: a.a + turn * e,
      // Distances change by the same part each moment
      d: a.d * (b.d / a.d) ** e,
      y: mix(a.y, b.y, e),
      f: mix(a.f, b.f, e),
    }),
    // How much each roof asks for, in the middle of an arc that starts and ends at nothing
    N = 160,
    room = 3 + m * 0.02;
  // From one neighbourhood to another it goes a little higher, so as not to run just over the roofs
  let up = Math.max(0, m - 150) * 0.12,
    path = 0,
    p = null;
  for (let i = 0; i <= N; i++) {
    const e = i / N,
      o = at(e),
      q = eye(o);
    if (p) path += Math.hypot(q[0] - p[0], q[1] - p[1]);
    p = q;
    // Close to its ends the way is already as low as the two views
    const k = 4 * e * (1 - e);
    if (k > 0.12) up = Math.max(up, (over(...q) + room - o.y) / k);
  }
  if (up > 160) return null;
  return {
    l,
    up,
    ms: clamp(1100 + 260 * Math.sqrt(Math.max(l, m, path * 0.8) + up), 1500, 7500),
    view: u => {
      const e = soft(clamp(u, 0, 1)),
        o = at(e);
      // What it looks at rises too, or it would look straight down from the top of the arc
      const rise = up * 4 * e * (1 - e);
      o.y += rise;
      o.h = mix(ha, hb, e) + rise * 0.8 - ground(o.x, o.z);
      return o;
    },
  };
};
