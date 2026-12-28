import * as T from 'three';
import { Kit } from '../portada/kit.js';
import { col } from '../portada/color.js';

const line = col('#fff8de'),
  iron = col('#525a5e'),
  zinc = col('#a6acae'),
  cream = col('#e7dec4'),
  track = col('#569d91'),
  turf = col('#547940'),
  stripe = col('#638a47'),
  gold = col('#eaba45');
const v = (x, y, z) => new T.Vector3(x, y, z);

// Straight sections between two half circles. The same outline describes a lane or the centre circle.
function oval(k, d, r, w, y, c) {
  const p = (s, i, a) => v(s * (d + a * Math.cos((i * Math.PI) / 24)), y, a * Math.sin((i * Math.PI) / 24));
  for (const s of [-1, 1]) {
    for (let i = -12; i < 12; i++) k.quad(p(s, i, r), p(s, i + 1, r), p(s, i + 1, r + w), p(s, i, r + w), c);
    if (d) k.quad(p(1, 12 * s, r), p(1, 12 * s, r + w), p(-1, 12 * s, r + w), p(-1, 12 * s, r), c);
  }
}
function field(k, w, h) {
  const l = w / 2,
    b = h / 2;
  k.box(-l - 2, l + 2, -2.8, 0, -b - 2, b + 2, turf);
  for (let i = 0; i < 14; i += 2)
    k.quad(
      v(-l + (i * w) / 14, 0.012, -b),
      v(-l + (i * w) / 14, 0.012, b),
      v(-l + ((i + 1) * w) / 14, 0.012, b),
      v(-l + ((i + 1) * w) / 14, 0.012, -b),
      stripe,
    );
  const paint = (x, z, u, t) => k.bar([x, 0.045, z], [u, 0.045, t], 0.19, line, 0, 0.03);
  paint(0, -b, 0, b);
  oval(k, 0, 9.1, 0.18, 0.055, line);
  for (const s of [-1, 1]) {
    const x = l * s;
    paint(x, b, x, -b);
    paint(-l, s * b, l, s * b);
    for (const [depth, span] of [
      [16.5, 20.16],
      [5.5, 9.16],
    ]) {
      const a = x - s * depth;
      paint(a, -span, a, span);
      for (const t of [-1, 1]) paint(x, t * span, a, t * span);
    }
    for (const t of [-3.66, 3.66]) {
      k.bar([x, 0, t], [x, 2.44, t], 0.16, line);
      k.bar([x, 2.44, t], [x + s * 1.59, 0.02, t], 0.083, line);
    }
    k.bar([x, 2.44, -3.66], [x, 2.44, 3.66], 0.16, line);
  }
}
function stadium(k) {
  k.box(-88, 88, -2.5, -0.09, -47, 47, col('#827c67'));
  oval(k, 42.2, 36.5, 8.54, 0.016, track);
  for (let i = 0; i <= 7; i++) oval(k, 42.2, 36.5 + i * 1.22, 0.084, 0.06, cream);
  for (let i = 0; i < 7; i++)
    k.box(40 - i * 1.56, 40.19 - i * 1.56, 0.04, 0.07, 36.5 + i * 1.22, 37.72 + i * 1.22, cream);
  field(k, 105, 65);
  // The yellow west stand, separated into seating blocks by concrete stairs.
  for (let i = 0; i < 16; i++) {
    const z = -48 - i * 0.9,
      y = 1 + i * 0.48;
    k.box(-56, 56, -2, y, z - 0.9, z, zinc, 0, cream);
    for (let j = -4; j < 4; j++) {
      const x = j * 14;
      k.box(x + 0.97, x + 13.03, y, y + 0.35, z - 0.83, z - 0.32, gold, 0, i % 4 ? gold : cream);
    }
  }
  for (const x of [-55, -28, 0, 28, 55]) {
    k.bar([x, 0, -62], [x, 10, -62], 0.26, iron);
    k.bar([x, 9.74, -62], [x, 11.7, -48], 0.29, iron);
  }
  k.box(-56, 56, 8.19, 10, -63, -62, iron);
  k.quad(v(-56, 9.95, -63), v(-56, 11.93, -48), v(56, 11.93, -48), v(56, 9.95, -63), zinc);
  for (const x of [-64, 64])
    for (const z of [-36, 36]) {
      k.log([x, -1, z], [x, 26, z], 0.51, 0.24, zinc);
      k.box(x - 3.5, x + 3.5, 25, 28, z - 0.4, z + 0.4, iron);
      for (let i = -3; i <= 3; i++)
        for (const y of [25.79, 27.15]) {
          const a = x + i * 0.95;
          k.box(a - 0.36, a + 0.36, y - 0.45, y + 0.45, z - 0.52, z + 0.52, line);
        }
    }
  k.box(84, 85, 4, 11, -7, 7, iron);
  for (const z of [-5, 5]) k.bar([84, 0, z], [84, 6, z], 0.32, iron);
}

// Fit each playing surface to the local slope without distorting the goal frames.
export function sports({ ground, patch }) {
  const material = patch(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), {
    col: 'diffuseColor.rgb*=.8+.36*texture2D(uN,vW.xz/56.).r;',
  });
  const sites = [
    [41112, -28542, 2.064 - Math.PI, 105, 65, stadium],
    [40434, -27198, 0.573, 102, 65],
    [40514, -27255, 0.589, 81, 51],
    [41698, -29195, 1.913, 99, 66],
    [38175, -26456, 1.873, 108, 69],
    [38261, -26427, 1.889, 90, 60],
    [38240, -27720, 1.721, 86, 64],
    [37585, -24463, 2.086, 108, 72],
    [37385, -24550, 2.165, 104, 59],
    [37467, -24515, 2.151, 103, 68],
    [41635, -30522, 0.696, 108, 67],
    [40615, -29817, 2.337, 101, 67],
  ];
  const fields = sites.map(([x, z, a, w, h, build = field]) => {
    const c = Math.cos(a),
      s = Math.sin(a);
    const y = (u, t) => ground(x + u * c - t * s, z + u * s + t * c);
    const dx = (y(w / 2, 0) - y(-w / 2, 0)) / w,
      dz = (y(0, h / 2) - y(0, -h / 2)) / h;
    let base = y(0, 0);
    for (let u = -w / 2; u <= w / 2; u += 8)
      for (let t = -h / 2; t <= h / 2; t += 8) base = Math.max(base, y(u, t) - u * dx - t * dz);
    const k = new Kit().place(x, base + 0.25, z, -a);
    k.m.elements[1] = dx;
    k.m.elements[9] = dz;
    build(k, w, h);
    return k.mesh(material);
  });
  return [...fields, racecourse(ground, material)];
}

// Centre line of the two unequal bends of the Club Hípico, from OpenStreetMap.
// Sample along the straights as well, so the running rails follow the slope.
function racecourse(ground, material) {
  const centre = [
    [40520, -27815],
    [40511, -27783],
    [40511, -27751],
    [40522, -27720],
    [40541, -27693],
    [40567, -27674],
    [40597, -27663],
    [40629, -27662],
    [40661, -27670],
    [40688, -27687],
    [40709, -27711],
    [40957, -28051],
    [40972, -28083],
    [40978, -28118],
    [40975, -28154],
    [40963, -28187],
    [40943, -28216],
    [40915, -28240],
    [40882, -28255],
    [40846, -28261],
    [40810, -28258],
    [40776, -28245],
    [40746, -28224],
    [40723, -28195],
  ];
  const k = new Kit(),
    dirt = col('#b59b79');
  const path = new T.CatmullRomCurve3(
    centre.map(([x, z]) => v(x, 0, z)),
    true,
  );
  const section = t => {
    const a = path.getPointAt(t),
      n = path.getTangentAt(t).cross(new T.Vector3(0, 1, 0));
    return [-7.5, 7.5].map(s => {
      const p = a.clone().addScaledVector(n, s);
      p.y = ground(p.x, p.z) + 0.28;
      return p;
    });
  };
  let last = section(0);
  for (let i = 1; i <= 240; i++) {
    const next = section(i / 240);
    k.quad(...last, next[1], next[0], dirt);
    for (const side of [0, 1]) {
      const a = last[side],
        b = next[side];
      k.bar([a.x, a.y - 1, a.z], [a.x, a.y + 1, a.z], 0.16, cream);
      k.bar([a.x, a.y + 1, a.z], [b.x, b.y + 1, b.z], 0.19, line);
    }
    last = next;
  }
  return k.mesh(material);
}
