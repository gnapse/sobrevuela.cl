// The station of Chile and the camp next to it. Where things stand comes from the satellite (export.py, camps); what they look like, from photos
import { mergeGeometries } from '../node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
export const createCamps = async ({ S, T, ground, patch }) => {
  const q = await fetch('data/web/camps.json');
  if (!q.ok) throw Error('camps.json: ' + q.status);
  const C = await q.json(),
    M = new T.Matrix4(),
    Q = new T.Quaternion(),
    UP = new T.Vector3(0, 1, 0);
  // Every part has its own colour at the points, so that a kind of building is one drawing
  const part = (g, c) => {
    g = g.index ? g.toNonIndexed() : g;
    const k = new T.Color(c),
      n = g.attributes.position.count,
      a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) k.toArray(a, i * 3);
    g.setAttribute('color', new T.BufferAttribute(a, 3));
    g.deleteAttribute('uv');
    return g;
  };
  const box = (l, h, w, x, y, z, c) => part(new T.BoxGeometry(l, h, w).translate(x, y + h / 2, z), c);
  // A tent like half a barrel, in stripes
  const tent = (l, w, h, stripes) => {
    const G = [],
      n = stripes.length;
    stripes.forEach((c, i) =>
      G.push(
        part(
          new T.CylinderGeometry(w / 2, w / 2, l / n, 16, 1, true, -Math.PI / 2, Math.PI)
            .rotateX(-Math.PI / 2)
            .scale(1, h / (w / 2), 1)
            .rotateY(Math.PI / 2)
            .translate(-l / 2 + (l * (i + 0.5)) / n, 0, 0),
          c,
        ),
      ),
    );
    for (const s of [-1, 1])
      G.push(
        part(
          new T.CircleGeometry(w / 2, 16, 0, Math.PI)
            .scale(1, h / (w / 2), 1)
            .rotateY((s * Math.PI) / 2)
            .translate((s * l) / 2, 0, 0),
          stripes[0],
        ),
      );
    return mergeGeometries(G);
  };
  const KIND = {
    // a red module of 2025, on legs, with its door, windows and steps
    module: mergeGeometries([
      box(6.2, 2.9, 3.1, 0, 0.9, 0, 0xc21a10),
      box(5.6, 0.18, 2.5, 0, 3.8, 0, 0xe4e6e8),
      box(1, 2, 0.06, -1.2, 1.1, 1.56, 0xe8e6e0),
      box(0.7, 0.7, 0.06, 1.2, 2, 1.56, 0x1d242b),
      box(1.4, 0.7, 1.1, -1.2, 0, 2.1, 0x6b7078),
      ...[-2.6, 2.6].flatMap(x => [-1.2, 1.2].map(z => box(0.18, 0.9, 0.18, x, 0, z, 0x22262a))),
    ]),
    hall: tent(16, 6.5, 3.6, [0xd9d7cf, 0xcac8c0, 0xd9d7cf]),
    dome: tent(5.5, 4, 2.4, [0xc9c21a, 0x15181a, 0xc9c21a, 0x15181a, 0xc9c21a]),
    big: tent(20, 7.5, 4.2, [0x2a2f33, 0x202428, 0x2a2f33]),
    shed: tent(9, 5, 3, [0x3c6d9c, 0xc9ccd0, 0x3c6d9c]),
  };
  const put = (geo, L) => {
    if (!L.length) return;
    const m = patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, side: T.DoubleSide })),
      o = new T.InstancedMesh(geo, m, L.length);
    L.forEach(([x, z, a], i) => {
      Q.setFromAxisAngle(UP, a);
      o.setMatrixAt(i, M.compose(new T.Vector3(x, ground(x, z) - 0.15, z), Q, new T.Vector3(1, 1, 1)));
    });
    o.castShadow = o.receiveShadow = true;
    o.computeBoundingSphere();
    S.add(o);
  };
  // The image has 10 m: a dark mark is one thing, or a few close together
  const by = { module: [], hall: [], dome: [], big: [], shed: [] };
  for (const [x, z, d, , a, r] of C.station)
    if (r > -0.015) {
      const n = d > 0.25 ? 3 : d > 0.17 ? 2 : 1;
      for (let i = 0; i < n; i++)
        by.module.push([x + Math.sin(a) * (i - (n - 1) / 2) * 5.5, z + Math.cos(a) * (i - (n - 1) / 2) * 5.5, a]);
    } else by.hall.push([x, z, a]);
  // The small tents of those who work there are too light for the satellite: their row is from photos
  for (let i = 0; i < 12; i++)
    by.dome.push([4040 + (i % 4) * 13 + Math.floor(i / 4) * 5, -262 + Math.floor(i / 4) * 14 - (i % 4) * 4, 0.35]);
  for (const [x, z, d, , a] of C.camp) by[d > 0.36 ? 'big' : 'shed'].push([x, z, a]);
  for (const k in by) put(KIND[k], by[k]);
  // The flag, by the modules
  const [fx, fz] = [4012, -258],
    pole = new T.Mesh(
      mergeGeometries([
        part(new T.CylinderGeometry(0.07, 0.09, 9, 6).translate(0, 4.5, 0), 0xdadada),
        box(3, 1, 0.04, 1.55, 7, 0, 0xffffff),
        box(3, 1, 0.04, 1.55, 6, 0, 0xc4161c),
        box(1, 1, 0.06, 0.55, 7, 0, 0x0b3a8c),
      ]),
      patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })),
    );
  pole.position.set(fx, ground(fx, fz), fz);
  pole.rotation.y = -0.5;
  pole.castShadow = true;
  S.add(pole);
};
