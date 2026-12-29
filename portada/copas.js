// A crown is a few lumps of leaves. The shader cuts holes between the leaves and moves the light from one lump to the next
export const crown = (T, lumps, det, trunk) => {
  let P = [],
    N = [],
    O = [];
  for (const [x, y, z, r, f] of lumps) {
    const g = new T.IcosahedronGeometry(1, det),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i),
        b = p.getY(i),
        c = p.getZ(i),
        k = 0.72 + 0.62 * Math.abs(Math.sin(a * 5.1 + y * 9 + c * 3.3) * Math.cos(b * 6.7 - x * 7));
      P.push(x + a * r * k, y + b * r * f * k, z + c * r * k);
      // Light as if the whole crown were one round thing, with a part of each lump
      const n = new T.Vector3(a * 0.75 + x * 0.9, b * 0.75 + (y - 0.55) * 1.1 + 0.12, c * 0.75 + z * 0.9).normalize();
      N.push(n.x, n.y, n.z);
      // How deep inside the crown: the under side is dark
      O.push(Math.min(1, Math.max(0.18, 0.5 + 0.42 * b + 0.55 * (y - 0.6))));
    }
  }
  if (trunk) {
    const g = new T.CylinderGeometry(0.018, 0.034, 0.62, 5, 1, true).toNonIndexed(),
      p = g.attributes.position,
      n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      P.push(p.getX(i) + 0.05 * p.getY(i), p.getY(i) + 0.27, p.getZ(i));
      N.push(n.getX(i), n.getY(i), n.getZ(i));
      O.push(-1);
    }
  }
  // Triangles share their corners, so the graphics card works out each corner once instead of six times
  const I = [],
    at = new Map(),
    V = [[], [], []];
  for (let i = 0; i < O.length; i++) {
    const v = [...P.slice(i * 3, i * 3 + 3), ...N.slice(i * 3, i * 3 + 3), O[i]],
      k = v.map(u => Math.round(u * 1e4)).join();
    if (!at.has(k)) {
      at.set(k, V[2].length);
      V[0].push(...v.slice(0, 3));
      V[1].push(...v.slice(3, 6));
      V[2].push(v[6]);
    }
    I.push(at.get(k));
  }
  [P, N, O] = V;
  const q = new T.BufferGeometry();
  q.setIndex(I);
  q.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  q.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  q.setAttribute('oc', new T.Float32BufferAttribute(O, 1));
  return q;
};
export const PINE = [
  [0.02, 0.8, 0.03, 0.22, 0.85],
  [0.24, 0.64, 0.1, 0.24, 0.75],
  [-0.22, 0.66, 0.15, 0.25, 0.8],
  [0.05, 0.6, -0.26, 0.26, 0.8],
  [-0.16, 0.45, -0.12, 0.3, 0.8],
  [0.17, 0.42, 0.24, 0.25, 0.75],
  [-0.05, 0.38, 0.3, 0.2, 0.8],
];
