// The houses of the town and the trees.
import * as T from 'three';
import { Kit, rect } from './kit.js';
import { house, pane, flue, pick, WALLS, ROOFS, door } from './vivienda.js';
import { col, random } from './color.js';
const mute = (c, k) => {
    const g = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
    return c.map(v => v + (g - v) * k);
  },
  WHITE = col('#dedcd4'),
  GREY = [
    '#a5a7a5',
    '#8c8d8b',
    '#c2c3bf',
    '#6c6e70',
    '#8f4a42',
    '#7d3b38',
    '#5f7f8f',
    '#5c7f6c',
    '#9c6a55',
    '#4f5356',
    '#b0aca2',
  ];
// Roofs around the church, seen in the aerial photo of December 2026: x, y, colour
const SEEN = [
  [-1, 81, '#8a6a58'],
  [-26, 44, '#a4a8a8'],
  [112, 14, '#b9333a'],
  [110, -12, '#4a4d52'],
  [112, 60, '#8a2d34'],
  [30, 50, '#9a5146'],
  [-18, -8, '#55524e'],
  [-3, 18, '#6b6660'],
  [26, 22, '#8b8a86'],
  [56, 47, '#a89a92'],
  [55, 75, '#9c4a42'],
];
// Walls and a roof for one rectangle of the map. near: with real windows; the others have them drawn by the shader
// given: colours of the roof and the walls, where a photo shows them
export function home(k, r, [x, y, z, l, w, a, h, cr, cg, cb], near, given, dull = 0.3) {
  // The gable is on the short side, and x of the house runs along the long one
  k.seed = r();
  k.place(x, z - 0.3, -y, a);
  const big = l * w > 260,
    shore = x < -615 && x > -740 && y > -330 && y < 40,
    soft = r() < (shore ? 0.22 : 0.5),
    c =
      big && r() < 0.6
        ? col(pick(['#b9b7ae', '#a19c8f', '#c9b07a', '#8d8f8e', '#a85a48', '#7f93a0'], r))
        : soft
          ? col(
              pick(
                ['#bdbcb4', '#a4a6a1', '#8d8f8a', '#c2b99f', '#7a6a59', '#5f4c3e', '#84918f', '#ab9a76', '#59595a'],
                r,
              ),
              0.85 + r() * 0.2,
            )
          : mute(col(pick(WALLS, r), 0.8 + r() * 0.2), shore ? 0.12 : dull),
    pale = given ? col(given[1]) : r() < (shore ? 0.1 : 0.22) ? col(pick(['#bfc0bb', '#a6a8a4', '#c6c2b4'], r)) : c,
    kind = big ? pick([0, 4], r) : pick([3, 3, 5, 5, 4, 4, 4], r),
    seen = SEEN.find(s => Math.hypot(s[0] - x, s[1] - y) < 13),
    bright = cr + cg + cb > 0 && Math.max(cr, cg, cb) > 1.25 * Math.min(cr, cg, cb),
    roof = given
      ? col(given[0])
      : seen
        ? col(seen[2])
        : cr + cg + cb > 0
          ? bright
            ? [cr / 330, cg / 330, cb / 330]
            : (([a, b, c]) => [0.32, 0.32, 0.31].map(v => v * (0.6 + ((a + b + c) / 3) * 0.8)))([r(), r(), r()])
          : col(pick(GREY, r), 0.85 + r() * 0.3),
    rise = Math.min(big ? 3.4 : 2.6, w * (big ? 0.13 : 0.2 + r() * 0.1)),
    H = h + 0.3,
    b = l / 2,
    d = w / 2;
  if (near && l < 40) {
    house(k, {
      x0: -b,
      x1: b,
      z0: d,
      z1: -d,
      h: H,
      rise,
      wall: pale,
      kind,
      roof,
      along: 'x',
      trim: r() < 0.7 ? WHITE : pale.map(v => v * 0.6),
      over: big ? 0.25 : 0.4,
    });
    const t = r() < 0.75 ? WHITE : col('#6b4a34'),
      F = Math.max(1, Math.round(H / 2.8));
    for (const [f, q] of [
      [k.face([0, 0, d], 0), l],
      [k.face([0, 0, -d], 180), l],
      [k.face([b, 0, 0], 90), w],
      [k.face([-b, 0, 0], -90), w],
    ]) {
      const n = Math.floor(q / 2.9);
      for (let s = 0; s < F; s++)
        for (let i = 0; i < n; i++) {
          const m = -q / 2 + (q * (i + 0.5)) / n;
          if (r() < 0.2) continue;
          if (!s && r() < 0.14)
            door(f, m, 0.9, pick([col('#7a4a30'), col('#7c2f30'), col('#d9d7cf'), col('#40566b')], r));
          else
            pane(f, m, s * 2.65 + 1.15, 0.95 + r() * 0.75, 1 + r() * 0.25, {
              c: t,
              nx: 2,
              ny: r() < 0.4 ? 2 : 1,
              sill: false,
            });
        }
    }
    if (!big && r() < 0.8) flue(k, (r() - 0.5) * l * 0.6, H + rise * 0.5, (r() - 0.5) * d, 1.3 + r() * 0.6);
    return;
  }
  const wk = q => 20 + kind + Math.min(0.99, q / 64),
    v = (x, y, z) => new T.Vector3(x, y, z),
    o = big ? 0.2 : 0.4,
    dy = (rise / d) * o;
  k.face([0, 0, d], 0).fill(rect(0, l, 0, H), 0, pale, wk(b));
  k.face([0, 0, -d], 180).fill(rect(0, l, 0, H), 0, pale, wk(b));
  for (const e of [-1, 1]) {
    const f = k.face([e * b, 0, 0], e * 90);
    f.fill(rect(0, w, 0, H), 0, pale, wk(d));
    f.fill(
      [
        [-d, H],
        [d, H],
        [0, H + rise],
      ],
      0,
      pale,
      kind,
    );
  }
  const A = (s, e) => v(s * (b + o), H - dy + 0.07, e * (d + o)),
    R = s => v(s * (b + o), H + rise + 0.07, 0);
  k.quad(A(-1, 1), A(1, 1), R(1), R(-1), roof, 8);
  k.quad(A(1, -1), A(-1, -1), R(-1), R(1), roof, 8);
  const dn = p => p.setY(p.y - 0.18);
  k.quad(dn(A(-1, 1)), dn(A(1, 1)), A(1, 1), A(-1, 1), WHITE, 0);
  k.quad(dn(A(1, -1)), dn(A(-1, -1)), A(-1, -1), A(1, -1), WHITE, 0);
}
// Pictures of leaves, drawn here: a loose bunch, and the hanging branches of a willow
const leaves = (kind, n = 256) => {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d'),
    r = random(kind + 11);
  const leaf = (px, py, l, a, g) => {
    x.save();
    x.translate(px, py);
    x.rotate(a);
    x.fillStyle = `rgb(${g * 0.92},${g},${g * 0.72})`;
    x.beginPath();
    x.ellipse(0, 0, l, l * (kind === 1 ? 0.2 : 0.5), 0, 0, 7);
    x.fill();
    x.restore();
  };
  if (kind === 1)
    for (let i = 0; i < 34; i++) {
      let px = n * (0.12 + 0.76 * r()),
        py = r() * n * 0.25;
      const L = n * (0.45 + 0.5 * r()),
        s = (r() - 0.5) * 0.25;
      for (let t = 0; t < L; t += 5)
        leaf(px + s * t + Math.sin(t / 17 + i) * 3, py + t, 7, 1.57 + (r() - 0.5) * 1.3, 150 + r() * 100);
    }
  else
    for (let i = 0; i < 420; i++) {
      const a = r() * 6.28,
        q = Math.pow(r(), 0.6) * n * 0.43 * (0.72 + 0.28 * Math.sin(a * 5 + 1) * Math.cos(a * 3));
      leaf(n / 2 + Math.cos(a) * q, n / 2 + Math.sin(a) * q, 4 + r() * 6.5, r() * 6.28, 120 + r() * 125);
    }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
// A tree of unit height: cards with leaves around a dark heart, and a trunk. 0 round, 1 willow, 2 tall and dark, 3 clipped round, 4 bush, 5 conifer, 6 araucaria
const tree = (kind, cards) => {
  const r = random(kind * 7 + cards),
    P = [],
    N = [],
    V = [],
    C = [],
    I = [],
    S = [
      [0.44, 0.45, 0.5],
      [0.5, 0.42, 0.6],
      [0.17, 0.48, 0.52],
      [0.42, 0.37, 0.62],
      [0.62, 0.5, 0.42],
      [0.27, 0.5, 0.5],
      [0.4, 0.36, 0.64],
    ][kind];
  const card = (p, n, s, up) => {
    const u = new T.Vector3().crossVectors(up, n).normalize(),
      w = new T.Vector3().crossVectors(n, u).normalize(),
      o = P.length / 3;
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const q = p
        .clone()
        .addScaledVector(u, a * s)
        .addScaledVector(w, b * s * (kind === 1 ? 1.35 : 1));
      P.push(q.x, q.y, q.z);
      const m = new T.Vector3(q.x / S[0], (q.y - S[2]) / S[1] + 0.25, q.z / S[0]).normalize();
      N.push(m.x, m.y, m.z);
      V.push((a + 1) / 2, (b + 1) / 2);
      // Darker inside and below
      const e = Math.min(1, Math.hypot(p.x / S[0], (p.y - S[2]) / S[1], p.z / S[0]));
      const k = (0.3 + 0.75 * e * e) * (0.66 + 0.42 * Math.max(0, Math.min(1, (q.y - S[2]) / S[1] / 2 + 0.55)));
      C.push(k, k, k);
    }
    I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  // Lumps, so that the crown is not a ball
  const lump = Array.from({ length: 7 }, () => new T.Vector3(r() - 0.5, r() - 0.45, r() - 0.5).normalize());
  for (let i = 0; i < cards; i++) {
    const t = i * 2.39996,
      h = 1 - (2 * (i + 0.5)) / cards,
      q = Math.sqrt(1 - h * h),
      d = new T.Vector3(Math.cos(t) * q, h, Math.sin(t) * q),
      b = Math.max(...lump.map(l => l.dot(d))),
      e = (i % 4 ? 0.88 : 0.55) * (0.62 + 0.42 * b * b * b + 0.16 * r());
    const taper = kind === 2 ? 1 - 0.55 * Math.max(0, d.y) : 1,
      p = new T.Vector3(d.x * S[0] * e * taper, S[2] + d.y * S[1] * e, d.z * S[0] * e * taper);
    if (p.y < 0.1) p.y = 0.1 + r() * 0.05;
    if (kind === 5) {
      // Branches in floors, wide below, that hang a little
      const u = ((i + 0.5) / cards) ** 1.25,
        f = Math.min(0.99, 0.65 * (Math.round(u * 15) / 15) + 0.35 * u + 0.03 * (r() - 0.5)),
        q = 0.25 * (1 - f) ** 0.8 * (i % 3 ? 1 : 0.5) * (0.75 + 0.45 * r()) + 0.008;
      p.set(Math.cos(t) * q, 0.09 + 0.87 * f + 0.02 * r() - q * 0.22, Math.sin(t) * q);
    }
    let o = d;
    if (kind === 6) {
      // Whorls of long branches that rise at their ends, each one with lumps of leaves: a dome over a tall trunk
      const w = i % 9,
        f = w / 8,
        n = 9 - Math.floor(f * 5),
        b = ((Math.floor(i / 9) % n) / n) * 6.283 + w * 1.3 + 0.3 * Math.sin(w * 9 + (Math.floor(i / 9) % n) * 5),
        q = 0.38 * Math.sqrt(Math.max(0.02, 1 - (0.1 + 0.9 * f) ** 2.4)) * (0.88 + 0.2 * Math.sin(b * 3 + w)),
        z = [1, 0.96, 0.72, 0.45][Math.floor(i / 171) % 4];
      o = new T.Vector3(r() - 0.5, r() - 0.42, r() - 0.5).normalize();
      p.set(Math.cos(b) * q * z, 0.35 + 0.57 * f + 0.05 * z * z, Math.sin(b) * q * z).addScaledVector(
        o,
        0.062 * (0.55 + 0.45 * r()) * (1.15 - 0.4 * f),
      );
    }
    const n =
      kind === 5
        ? new T.Vector3(Math.cos(t) * (0.6 + r()), 0.9, Math.sin(t) * (0.6 + r())).normalize()
        : kind === 1
          ? new T.Vector3(d.x, 0.15, d.z).normalize()
          : o
              .clone()
              .add(new T.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.5))
              .normalize();
    card(
      p,
      n,
      (kind === 5 ? 0.035 + 0.13 * (1 - p.y) : kind === 6 ? 0.155 : kind === 2 ? 0.13 : kind === 1 ? 0.16 : 0.15) *
        Math.sqrt(90 / cards) *
        (0.8 + 0.4 * r()),
      Math.abs(n.y) > 0.95 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0),
    );
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(V, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  const w = new T.IcosahedronGeometry(1, 2);
  {
    const p = w.attributes.position,
      c = [];
    for (let i = 0; i < p.count; i++) {
      const d = new T.Vector3().fromBufferAttribute(p, i),
        k = (0.5 + 0.1 * Math.sin(d.x * 7 + d.y * 5) * Math.cos(d.z * 6)) * (kind > 4 ? 1.25 : 1),
        // The conifer narrows to its top
        f = kind === 2 ? 1 - 0.5 * Math.max(0, d.y) : kind === 5 ? 0.62 * (1 - d.y) * 0.5 + 0.05 : kind === 6 ? 0.3 : 1;
      p.setXYZ(i, d.x * S[0] * k * f, S[2] + d.y * S[1] * k * (kind === 5 ? 0.75 : 1), d.z * S[0] * k * f);
      const q = 0.13 + 0.07 * d.y;
      c.push(q, q, q);
    }
    w.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  }
  const s =
    kind === 6
      ? new T.CylinderGeometry(0.017, 0.029, 0.9, 10).translate(0, 0.43, 0)
      : new T.CylinderGeometry(0.018, 0.032, 0.6, 6).translate(0, 0.28, 0);
  return { g, w, s };
};
export function trees(scene, L, data) {
  const tx = { 0: leaves(0), 1: leaves(1) },
    leaf = k =>
      L.patch(
        new T.MeshStandardMaterial({
          map: tx[k === 1 ? 1 : 0],
          vertexColors: true,
          alphaTest: 0.42,
          side: T.DoubleSide,
          roughness: 0.85,
        }),
        {
          f: '',
          // Light goes through the leaves towards the sun
          nor: 'normal=normalize(vNormal);',
          em: 'float bk=pow(max(dot(normalize(vW-cameraPosition),uSun),0.),3.);outgoingLight+=diffuseColor.rgb*vec3(1.2,1.25,.5)*bk*.9*ao;',
        },
      ),
    body = L.patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })),
    bark = L.patch(new T.MeshStandardMaterial({ color: new T.Color('#5d5044'), roughness: 1 })),
    depth = k =>
      new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: tx[k === 1 ? 1 : 0], alphaTest: 0.42 });
  const by = {},
    n = data.length / 5;
  for (let i = 0; i < n; i++) {
    const x = data[i * 5] / 10,
      z = -data[i * 5 + 1] / 10,
      k = data[i * 5 + 4],
      q = `${k},${Math.floor(x / 220)},${Math.floor(z / 220)}`;
    (by[q] ||= []).push([x, data[i * 5 + 2] / 10, z, data[i * 5 + 3] / 10]);
  }
  const G = [0, 1, 2, 3, 4, 5, 6].map(k =>
      k > 4 ? [tree(k, k > 5 ? 2400 : 640), tree(k, k > 5 ? 520 : 130)] : [tree(k, 130), tree(k, 34)],
    ),
    M = [0, 1, 2, 3, 4, 5, 6].map(k => [leaf(k), depth(k)]),
    out = [],
    m = new T.Matrix4(),
    Q = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0),
    c = new T.Color(),
    r = random(5);
  for (const [q, A] of Object.entries(by)) {
    const k = +q.split(',')[0],
      two = [];
    const mats = [],
      cols = [];
    let X = 0,
      Z = 0;
    for (const [x, y, z, h] of A) {
      const s = (k === 1 ? 6 + h * 0.75 : h > 11 && k !== 2 && k < 5 ? 5 + h * 0.6 : h) * (0.75 + 0.5 * r());
      mats.push(
        m.compose(new T.Vector3(x, y - 0.25, z), Q.setFromAxisAngle(up, r() * 6.28), new T.Vector3(s, h, s)).clone(),
      );
      const t = r();
      cols.push(
        (k === 1
          ? c.setRGB(0.2 + 0.06 * t, 0.27 + 0.05 * t, 0.09)
          : k === 5
            ? c.setRGB(0.05 + 0.02 * t, 0.1 + 0.02 * t, 0.045)
            : k === 6
              ? c.setRGB(0.07 + 0.015 * t, 0.095 + 0.015 * t, 0.036)
              : k === 2
                ? c.setRGB(0.05 + 0.025 * t, 0.085 + 0.025 * t, 0.04)
                : k === 4
                  ? c.setRGB(0.1 + 0.07 * t * t, 0.155 + 0.05 * t, 0.045)
                  : k === 3
                    ? c.setRGB(0.1 + 0.03 * t, 0.17 + 0.03 * t, 0.042)
                    : c.setRGB(0.085 + 0.13 * t * t, 0.14 + 0.09 * t, 0.05 + 0.03 * t)
        ).clone(),
      );
      X += x / A.length;
      Z += z / A.length;
    }
    for (const [d, g] of G[k].entries()) {
      const set = [];
      for (const [geo, mat, dm, tint] of [
        [g.g, M[k][0], M[k][1], 1],
        [g.w, body, null, 0.8],
        ...(d ? [] : [[g.s, bark, null, 0]]),
      ]) {
        const o = new T.InstancedMesh(geo, mat, A.length);
        mats.forEach((q, i) => {
          o.setMatrixAt(i, q);
          if (tint) o.setColorAt(i, cols[i]);
        });
        if (dm) o.customDepthMaterial = dm;
        o.castShadow = o.receiveShadow = true;
        o.computeBoundingSphere();
        scene.add(o);
        set.push(o);
      }
      two.push(set);
    }
    out.push({ X, Z, two });
  }
  // Fine trees near the camera, simple ones far away
  return (p, k = 1) => {
    for (const { X, Z, two } of out) {
      const near = Math.hypot(p.x - X, p.y * 0.8, p.z - Z) < 520 * k;
      for (const o of two[0]) o.visible = near;
      for (const o of two[1]) o.visible = !near;
    }
  };
}
