import * as T from 'three';
import { Kit } from '../portada/kit.js';
import { col, random } from '../portada/color.js';

const rust = col('#85412b'),
  dark = col('#472f28'),
  timber = col('#976539'),
  chalk = col('#e2dbc4'),
  black = col('#283438');
function hull(k, l, w, h, paint, wreck = false) {
  const rng = random(575);
  const width = t => w * 0.5 * Math.sqrt(Math.max(0, 1 - Math.pow(t, 4)));
  const rim = t => h * (1 + 0.24 * t * t);
  const steps = Math.ceil(l / 2);
  for (let i = 0; i < steps; i++) {
    const a = (i * 2) / steps - 1,
      b = ((i + 1) * 2) / steps - 1;
    const pt = (s, t, y) => new T.Vector3(s * width(t), y, t * l * 0.5);
    if (!wreck) k.quad(pt(-1, a, rim(a)), pt(-1, b, rim(b)), pt(1, b, rim(b)), pt(1, a, rim(a)), timber);
    for (const s of [-1, 1]) {
      const depth = wreck ? -2 : -0.6;
      const drop = wreck && Math.abs(a) < 0.7 && rng() < 0.25 ? rng() * 0.92 : 0;
      const p = pt(s, a, rim(a) * (1 - drop)),
        q = pt(s, b, rim(b) * (1 - drop));
      k.quad(pt(s, a, depth), pt(s, b, depth), q, p, wreck && rng() < 0.38 ? dark : paint);
      if (!wreck) k.bar(p.toArray(), q.toArray(), 0.21, chalk);
      else if (i % 2 === 0) k.bar(pt(-1, a, h * 0.52).toArray(), pt(1, a, h * 0.52).toArray(), 0.25, dark);
    }
  }
}

// Masts and yards without sails on the museum replicas, on display ashore.
function rig(k, l, w, h, count) {
  const tall = 0.78 * l;
  k.bar([0, h, l * 0.36], [0, h * 1.8, l * 0.71], 0.26, timber);
  k.box(-w * 0.38, w * 0.38, h, h * 1.52, -l * 0.44, -l * 0.18, dark, 0, timber);
  for (let i = 0; i < count; i++) {
    const z = (i - (count - 1) / 2) * l * 0.255,
      y = h + tall * (i === 0 ? 0.75 : i === 1 ? 1 : 0.86);
    k.log([0, h, z], [0, y, z], 0.23, 0.105, timber);
    for (const s of [-1, 1]) {
      for (const a of [-1, 1]) k.bar([s * w * 0.4, h, z + a * 1.65], [0, y * 0.81, z], 0.069, dark);
      for (const t of [0.57, 0.76, 0.9]) k.bar([0, y * t, z], [s * w * (1.49 - t), y * t, z], 0.13, timber);
    }
    k.box(0, 0.07, y - 0.98, y, z - 2, z, rust);
  }
}
export function vessels({ ground, patch }) {
  const mat = patch(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  const museum = new Kit();
  for (const [x, z, a, l, w, h, n] of [
    [41549, -32404, 0.137, 30, 8.2, 4.3, 3],
    [41534, -32357, 1.569, 25, 5.6, 4.2, 3],
    [41590, -32321, 1.237, 16.4, 5, 2.7, 2],
    [41588, -32339, 1.249, 7.6, 2.4, 1, 0],
  ]) {
    museum.place(x, ground(x, z), z, Math.PI / 2 - a);
    hull(museum, l, w, h, n === 3 && l === 30 ? black : dark);
    if (n) rig(museum, l, w, h, n);
  }
  const south = new Kit();
  for (const [x, z, a, l, w, h, masts] of [
    [38477, -24065, 2.54, 76, 12, 4, 0],
    [38864, -24680, 2.63, 81, 12, 5, 4],
    [41606, -32473, 0.17, 50, 10, 2, 0],
  ]) {
    const k = z < -32000 ? museum : south;
    k.place(x, 0, z, a);
    hull(k, l, w, h, rust, true);
    for (let i = 0; i < masts; i++) k.log([0, 0, (i - 1.5) * 15], [0, 12, (i - 1.5) * 15], 0.49, 0.39, dark);
  }
  return [museum.mesh(mat), south.mesh(mat)];
}
