// The flight between two views of the menu. The camera climbs, keeps one altitude and comes down. The altitude is chosen before it leaves, from the highest ground on the way and the length of the flight, so the ground under it never moves the camera.
// A view: { x, z, h, a, d, y, f }, as in places.mjs, with a in radians. ground(x, z): height of the ground
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  soft = v => ((v = clamp(v, 0, 1)), v * v * v * (v * (6 * v - 15) + 10)),
  mix = (a, b, t) => a + (b - a) * t,
  LIFT = 0.42; // the part of the time it climbs, and the same to come down
const eye = o => [o.x + Math.sin(o.a) * o.d, o.y, o.z + Math.cos(o.a) * o.d];
export const flight = (a, b, ground) => {
  const A = eye(a),
    B = eye(b),
    dip = (o, e) => Math.atan2(e[1] - ground(o.x, o.z) - o.h, o.d), // how much it looks down
    pa = dip(a, A),
    pb = dip(b, B),
    turn = Math.atan2(Math.sin(b.a - a.a), Math.cos(b.a - a.a)),
    l = Math.hypot(A[0] - B[0], A[2] - B[2]),
    // The climb goes first: it has done half of it when it has covered 6% of the way
    up = u => soft(Math.min(u, 1 - u) / LIFT),
    N = 240,
    way = Array.from({ length: N + 1 }, (_, i) => {
      const u = i / N,
        e = soft(u),
        w = clamp(l * 0.03, 10, 400);
      let g = 0;
      for (const [r, f] of [
        [0, 0],
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        g = Math.max(g, ground(mix(A[0], B[0], e) + r * w, mix(A[2], B[2], e) + f * w));
      return { u, e, g };
    }),
    // Room over the highest ground: 100 m for each kilometre at first, and less for each one more in a long flight
    room = 5000 * (1 - Math.exp(-l / 55000)),
    base = e => mix(A[1], B[1], soft(e));
  let top = Math.max(...way.map(p => p.g)) + 40 + room;
  top = Math.max(top, Math.max(A[1], B[1]) + room * 0.35);
  // Near the ends it is still low: if a hill is in the way there, it climbs higher, and so earlier
  const low = u => way.some(p => p.u > 0.04 && p.u < 0.96 && mix(base(p.e), u, up(p.u)) < p.g + 12);
  for (let i = 0; i < 12 && low(top); i++) top += 60 + room * 0.12;
  // High up it looks at the horizon a little, not straight down
  const pitch = Math.min(0.5, Math.max(0.3, (pa + pb) / 2)),
    far = clamp(l / 9000, 0, 1);
  return {
    l,
    top,
    ms: 2400 + 9000 * (1 - Math.exp(-l / 30000)),
    // At the moment u (0 to 1): where the camera is, its direction, how much it looks down and its lens
    at: u => {
      const e = soft(u),
        w = up(u);
      return {
        p: [mix(A[0], B[0], e), mix(base(e), top, w), mix(A[2], B[2], e)],
        a: a.a + turn * e,
        dip: mix(mix(pa, pb, e), pitch, w * far),
        f: mix(a.f, b.f, e),
      };
    },
  };
};
// The view of a camera on its way, so that a hand can take it in the middle of a flight: it looks at the first ground in front
export const view = ({ p, a, dip, f }, ground, max) => {
  const t = Math.tan(dip),
    at = d => [p[0] - Math.sin(a) * d, p[2] - Math.cos(a) * d];
  let d = 60;
  while (d < max && p[1] - t * d > ground(...at(d))) d *= 1.02;
  const [x, z] = at(d);
  return { x, z, h: p[1] - t * d - ground(x, z), a, d, y: p[1], f };
};
