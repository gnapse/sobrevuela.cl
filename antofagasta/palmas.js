import { frond } from '../portada/palmeras.js';
import { vegetation } from '../portada/vegetacion.js';
// The palms of the square and of the promenade: a trunk and a crown of leaves that hang. One shape, many copies, in squares of 400 m
import * as T from 'three';
const shape = (leaves, cuts) => {
  const P = [],
    N = [],
    O = [],
    tri = (a, b, c, n, o) => {
      P.push(...a, ...b, ...c);
      for (let i = 0; i < 3; i++) N.push(...n);
      O.push(...o);
    };
  for (let i = 0; i < 6; i++) {
    const [a, b] = [(i / 6) * 2 * Math.PI, ((i + 1) / 6) * 2 * Math.PI],
      p = (t, r, y) => [Math.cos(t) * r, y, Math.sin(t) * r],
      n = p((a + b) / 2, 1, 0);
    tri(p(a, 0.036, 0), p(b, 0.026, 0.86), p(b, 0.036, 0), n, [-1, -1, -1]);
    tri(p(a, 0.036, 0), p(a, 0.026, 0.86), p(b, 0.026, 0.86), n, [-1, -1, -1]);
  }
  for (let i = 0; i < leaves; i++) {
    const {
        angle: a,
        lift: up,
        length: L,
      } = vegetation
        ? frond(i, leaves)
        : { angle: i * 2.399, lift: 1.1 - (1.55 * i) / leaves, length: 0.33 + 0.05 * Math.sin(i * 7) },
      q = t => {
        const r = L * t * Math.cos(up * (1 - t * 0.5)),
          y = 0.87 + L * (Math.sin(up) * t - 0.75 * t * t);
        return [Math.cos(a) * r, y, Math.sin(a) * r];
      },
      s = [-Math.sin(a), 0, Math.cos(a)];
    for (let j = 0; j < cuts; j++) {
      const t = j / cuts,
        u = (j + 1) / cuts,
        w = v => 0.055 * Math.sin(Math.PI * Math.min(1, 0.18 + v * 0.82)) + 0.004,
        A = q(t),
        B = q(u),
        e = (p, k, d) => [p[0] + s[0] * k, p[1] - d, p[2] + s[2] * k];
      for (const k of [1, -1]) {
        const a1 = e(A, w(t) * k, w(t) * 0.5),
          b1 = e(B, w(u) * k, w(u) * 0.5),
          n = [Math.cos(a) * 0.35 + s[0] * k * 0.35, 0.8, Math.sin(a) * 0.35 + s[2] * k * 0.35],
          o = [0.4 + t * 0.6, 0.4 + u * 0.6];
        k > 0 ? tri(A, a1, B, n, [o[0], o[0], o[1]]) : tri(A, B, a1, n, [o[0], o[1], o[0]]);
        k > 0 ? tri(a1, b1, B, n, [o[0], o[1], o[1]]) : tri(a1, B, b1, n, [o[0], o[1], o[1]]);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('oc', new T.Float32BufferAttribute(O, 1));
  return g;
};
export function createPalms({ S, patch, height, lite }, list) {
  const near = shape(lite ? 16 : 26, 4),
    far = shape(11, 2),
    m = patch(new T.MeshLambertMaterial({ side: T.DoubleSide }), {
      v: 'attribute float oc;varying float vO;varying float vS;',
      vm: 'vO=oc;vS=fract(instanceMatrix[3].x*.713+instanceMatrix[3].z*.371);',
      f: 'varying float vO;varying float vS;',
      col: `diffuseColor.rgb=vO<0.?vec3(.20,.150,.105)*(.8+.4*texture2D(uN,vW.xy).r):mix(vec3(.050,.078,.026),vec3(.115,.150,.050),vO)*(.8+.45*vS);`,
    }),
    Q = new Map();
  for (const [x, z, h] of list) {
    const k = Math.floor(x / 400) + ',' + Math.floor(z / 400);
    if (!Q.has(k)) Q.set(k, []);
    Q.get(k).push([x, z, h]);
  }
  const M = new T.Matrix4(),
    E = [...Q.values()].map(L => {
      const o = new T.InstancedMesh(near, m, L.length);
      L.forEach(([x, z, h], i) => {
        M.makeRotationY(x * 7 + z).scale(new T.Vector3(h, h, h)).setPosition(x, height(x, z) - 0.2, z); // prettier-ignore
        o.setMatrixAt(i, M);
      });
      o.computeBoundingSphere();
      o.castShadow = o.receiveShadow = true;
      S.add(o);
      return o;
    });
  return p => {
    let fresh = false;
    for (const o of E) {
      const d = o.boundingSphere.distanceToPoint(p),
        on = d < (lite ? 1300 : 2400),
        g = d < 260 ? near : far;
      if (o.visible !== on || o.geometry !== g) fresh = true;
      o.visible = on;
      o.geometry = g;
    }
    return fresh;
  };
}
