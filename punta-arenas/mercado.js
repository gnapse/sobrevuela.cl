import * as T from 'three';
import { Kit, rect, round } from '../portada/kit.js';
import { col } from '../portada/color.js';
import { architectureMaterial } from './costanera.js';
import { sign } from './hoteles.js';

const brick = col('#a55e48'),
  mortar = col('#ce9977'),
  concrete = col('#9b9992'),
  steel = col('#40535a'),
  navy = col('#16506a'),
  zinc = col('#838f92'),
  timber = col('#daaa68'),
  oak = col('#986535'),
  white = col('#e7e6d9'),
  shade = col('#273d47');
const v = (...p) => new T.Vector3(...p);
// The seaward wall follows the Costanera, oblique to the blocks on Magallanes.
const slope = 5.93 / 13.9,
  angle = -Math.atan(slope),
  span = Math.hypot(13.9, 5.93);
const ridge = x => 15.64 - 3.24 * (x / 13.9) ** 2;

function waterfront(k, glass) {
  const f = k.face([0, 0, 0], (angle * 180) / Math.PI);
  f.block(-span, span, -1, 5.11, -0.46, 0, brick);
  for (let i = 1; i < 38; i++) {
    const y = i * 0.13;
    f.fill(rect(0, span * 2, y, y + 0.014), 0.012, mortar);
  }
  for (const x of [-13.94, -11.56, -9.04, -6.96, -4.88, -2.8, 0, 2.8, 4.88, 6.96, 9.04, 11.56, 13.94]) {
    const door = !x || Math.abs(x) === 11.56;
    const w = door ? (x ? 2.38 : 3.08) : 1.04;
    const opening = round(x, w, door ? 0.12 : 1.13, 3.62, 10).map(([a, y]) => [
      a,
      y > 3.62 ? 3.62 + (0.43 * (y - 3.62) * 2) / w : y,
    ]);
    f.fill(opening, 0.064, shade, 1);
    f.frame(opening, 0.09, 0, 0.121, steel);
    for (let i = -2; i <= 2; i++) f.fill(rect(x + (i * w) / 6, 0.044, door ? 0.12 : 1.13, 3.84), 0.14, steel);
    for (const y of [1.86, 3.25]) f.fill(rect(x, w, y, y + 0.081), 0.132, steel);
    if (door) {
      f.block(x - w / 2, x + w / 2, 2.97, 3.09, 0, 0.2, steel);
      f.block(x - 0.058, x + 0.058, 0.11, 3, 0, 0.19, steel);
    }
  }
  f.block(-2.17, 2.17, 4.68, 5.13, 0, 1.89, steel);
  // The sidewalk widens at the south end as the road turns.
  const curb = x => 2.33 - x * 0.062;
  for (let i = -10; i < 10; i++) {
    const a = (span * i) / 10,
      b = (span * (i + 1)) / 10;
    k.quad(f.at(a, 0.115, 0), f.at(a, 0.115, curb(a)), f.at(b, 0.115, curb(b)), f.at(b, 0.115, 0), col('#c8bda9'));
    k.quad(
      f.at(a, -0.41, curb(a)),
      f.at(b, -0.41, curb(b)),
      f.at(b, 0.115, curb(b)),
      f.at(a, 0.115, curb(a)),
      concrete,
    );
    k.bar(f.at(a, 0.116, 0.06).toArray(), f.at(a, 0.116, curb(a)).toArray(), 0.019, concrete);
  }
  for (const x of [-13, -7.99, -4.01, 4.01, 7.99, 13]) {
    const base = f.at(x, 0.06, curb(x) - 0.34),
      top = f.at(x, 0.86, curb(x) - 0.34);
    k.log(base.toArray(), top.toArray(), 0.1, 0.091, steel, 0, 8);
    k.log(f.at(x, 0.72, curb(x) - 0.34).toArray(), f.at(x, 0.78, curb(x) - 0.34).toArray(), 0.105, 0.105, timber);
  }
  // A single layer of glazing lets the upper dining room show through.
  const top = u => ridge(u * Math.cos(angle));
  const g = glass.face([0, 0, 0], (angle * 180) / Math.PI);
  for (let i = 0; i <= 20; i++) {
    const a = span * (i / 10 - 1),
      b = a + span / 10;
    f.block(a - 0.045, a + 0.045, 5.1, top(a), -0.1, 0.09, steel);
    if (i === 20) break;
    g.fill(
      [
        [a, 5.11],
        [b, 5.11],
        [b, top(b)],
        [a, top(a)],
      ],
      0,
      col(i % 3 ? '#508198' : '#658a9a'),
      1,
    );
    for (const y of [5.14, 6.51, 8.11, 9.61, 11.11, 12.68, 14.18]) {
      if (Math.min(top(a), top(b)) > y) f.block(a, b, y - 0.036, y + 0.04, -0.06, 0.11, steel);
    }
    f.strip(a, top(a), b, top(b), 0.57, -0.31, 0.46, timber);
    f.strip(a, top(a) + 0.32, b, top(b) + 0.32, 0.097, -0.39, 0.53, steel);
  }
  for (const s of [-1, 1]) {
    const x = span * s;
    f.block(x - 0.25, x + 0.25, -0.62, 13.25, -0.6, 0.37, concrete);
  }
}

function hall(k, glass) {
  // The hall narrows at the join with the older street wing. The rooflight
  // runs down its centre, crossing the curved laminated beams.
  const section = (t, back, dy = 0) => {
    const x = back ? 1.16 + 12.94 * t : 13.9 * t;
    return v(x, ridge(13.9 * t) + dy, back ? -23.46 : slope * x);
  };
  const beam = (t, r) => section(t, false, -0.44).lerp(section(t, true, -0.44), r);
  for (let i = -12; i < 12; i++) {
    const t = i / 12,
      u = (i + 1) / 12,
      light = i >= -2 && i < 2;
    const a = section(t, false),
      b = section(u, false),
      c = section(u, true),
      d = section(t, true);
    if (light) glass.quad(a, b, c, d, col('#b2d2dc'), 1);
    else {
      k.quad(a, b, c, d, zinc);
      k.quad(
        section(t, false, -0.19),
        section(t, true, -0.19),
        section(u, true, -0.19),
        section(u, false, -0.19),
        timber,
      );
    }
    k.bar(a.toArray(), d.toArray(), light ? 0.11 : 0.061, steel);
    k.quad(v(d.x, 6, d.z), v(c.x, 6, c.z), c, d, concrete);
    for (const r of [0.15, 0.46, 0.78]) k.bar(beam(t, r).toArray(), beam(u, r).toArray(), 0.22, timber, 0, 0.57);
  }
  for (const s of [-1, 1]) {
    const a = section(s, false),
      b = section(s, true);
    k.quad(v(a.x, -2, a.z), v(b.x, -2, b.z), b, a, concrete);
    for (let i = 0; i <= 8; i++) {
      const q = a.clone().lerp(b, i / 8);
      k.bar([q.x, -0.5, q.z], q.toArray(), 0.11, zinc);
    }
    k.bar(a.toArray(), b.toArray(), 0.26, steel);
  }
  const face = k.face([0, 0, 0], (angle * 180) / Math.PI);
  for (const h of [5, 8.14]) {
    const a = section(-1, false),
      b = section(1, false);
    k.quad(v(a.x, h, a.z), v(b.x, h, b.z), v(14.1, h, -23.46), v(-11.78, h, -23.46), col('#98866c'));
    face.block(-span, span, h - 0.48, h, -0.74, -0.19, white);
    // Timber counters and recessed stalls behind the dining area.
    for (let i = -2; i <= 2; i++) {
      const x = i * 4.25;
      face.block(x - 2.09, x + 2.09, h, h + 2.92, -9.68, -9.2, oak);
      face.block(x - 1.79, x + 1.79, h + 0.81, h + 2.35, -9.19, -9.12, shade);
      face.block(x - 2.03, x + 2.03, h + 2.36, h + 2.81, -9.18, -8.91, timber);
      face.block(x - 1.86, x + 1.86, h + 0.79, h + 0.94, -9.17, -8.54, white);
    }
    for (let j = -3; j <= 3; j++)
      for (const depth of [1.5, 5.1]) {
        const x = j * 3.78 + (depth > 2 ? -0.76 : 0.76);
        face.block(x - 0.62, x + 0.62, h + 0.71, h + 0.82, -depth - 0.49, -depth + 0.49, white, 0, navy);
        face.block(x - 0.08, x + 0.08, h, h + 0.71, -depth - 0.08, -depth + 0.08, oak);
        for (const s of [-1, 1]) {
          const a = x + s * 0.84;
          face.block(a - 0.22, a + 0.22, h + 0.4, h + 0.52, -depth - 0.26, -depth + 0.26, timber);
          face.block(a + s * 0.23 - 0.05, a + s * 0.23 + 0.05, h, h + 1.07, -depth - 0.26, -depth + 0.26, oak);
        }
      }
  }
  k.box(-11.7, 14.1, -1.4, 8.18, -23.58, -22.86, brick);
  // Blue posts and forked steel supports beneath the laminated beams.
  for (const r of [0.15, 0.46]) {
    for (let i = -3; i <= 3; i++) {
      const t = i / 4,
        { x, z } = beam(t, r);
      k.log([x, 5, z], [x, 10.13, z], 0.21, 0.21, navy);
      for (const s of [-1, 1]) {
        k.bar([x, 9.98, z], beam(t + s / 8, r).toArray(), 0.138, white);
        k.bar([x, 10.04, z], beam(t, r + s * 0.11).toArray(), 0.124, white);
      }
    }
  }
}

// Entrance off 21 de Mayo, on the other side of the through block.
function street(k) {
  const pale = col('#ce9075'),
    backAngle = Math.PI - Math.atan(4.94 / 22.62);
  const rear = k.face([3.21, 0, -45.92], (backAngle * 180) / Math.PI);
  const left = v(-8.1, 9.62, -48.39),
    right = v(14.52, 9.62, -43.45);
  const a = v(-9.42, 9.62, -23.39),
    b = v(14.1, 9.62, -23.39);
  k.quad(left, right, b, a, zinc);
  for (let i = 1; i < 16; i++) {
    k.bar(
      left
        .clone()
        .lerp(right, i / 16)
        .toArray(),
      a
        .clone()
        .lerp(b, i / 16)
        .toArray(),
      0.068,
      concrete,
    );
  }
  for (const x of [-5, 3, 10]) {
    k.log([x, 9.55, -28], [x, 11.72, -28], 0.27, 0.27, steel);
    k.log([x, 11.72, -28], [x, 11.91, -28], 0.44, 0.3, zinc, 0, 9);
  }
  for (const [p, q] of [
    [left, a],
    [right, b],
  ]) {
    k.quad(v(p.x, -1, p.z), v(q.x, -1, q.z), q, p, brick);
    k.bar(p.toArray(), q.toArray(), 0.26, steel);
  }
  rear.block(-11.57, 11.57, -1.45, 9.62, -0.32, 0, pale);
  rear.block(-11.65, 11.65, 9.42, 9.75, -0.4, 0.22, steel);
  for (const x of [-9, -5.46, -2.07, 1.32, 4.71]) {
    for (const y of [1.54, 5.74]) {
      const opening = round(x, 1.93, y, y + 1.97, 9);
      rear.fill(opening, 0.058, shade, 1);
      rear.frame(opening, 0.18, -0.1, 0.18, mortar);
      rear.fill(rect(x, 0.1, y, y + 2.92), 0.09, steel);
      rear.fill(rect(x, 1.94, y + 1.91, y + 2.02), 0.1, steel);
    }
  }
  const x = 8.62;
  const arch = round(x, 4.55, 1.06, 6.71, 16);
  rear.fill(arch, 0.07, shade, 1);
  rear.frame(arch, 0.29, 0, 0.36, timber);
  for (let i = -2; i <= 2; i++) rear.block(x + i * 1.08 - 0.058, x + i * 1.08 + 0.058, 1.07, 4.46, 0, 0.22, oak);
  for (const y of [1.36, 2.13, 4.38]) rear.block(x - 2.25, x + 2.25, y, y + 0.12, 0.1, 0.22, oak);
  for (const y of [5.66, 6.29, 6.92, 7.55, 8.18])
    rear.fill(rect(x, 2 * Math.min(2.27, Math.sqrt(5.17 - Math.max(0, y - 6.71) ** 2)), y, y + 0.079), 0.13, steel);
  rear.block(x - 2.38, x + 2.38, 4.47, 5.34, 0.08, 0.29, steel);
  const pos = rear.at(x, 4.92, 0.34);
  return sign(k, 'MERCADO MUNICIPAL', pos.x, pos.y, pos.z, 4.47, 0.52, backAngle);
}

export function market(k, patch) {
  const glass = new Kit();
  glass.m.copy(k.m);
  waterfront(k, glass);
  hall(k, glass);
  const material = architectureMaterial(patch);
  material.transparent = true;
  material.depthWrite = false;
  material.opacity = 0.54;
  const windows = glass.mesh(material);
  windows.castShadow = false;
  return [windows, street(k)];
}
