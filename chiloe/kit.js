// Builds meshes by hand, in metres: walls with openings, frames, bars, roofs. Every face knows its material (see KIND in look.js) and its place on the wall, so that the shader can draw planks or shingles at their real size.
import * as T from 'three';
const v = (x, y, z) => new T.Vector3(x, y, z),
  UP = v(0, 1, 0);
export class Kit {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.k = [];
    this.u = [];
    this.m = new T.Matrix4();
    this.seed = 0;
  }
  // The next things stand at x, y, z, turned by a (radians, from east to north)
  place(x, y, z, a = 0) {
    this.m.makeRotationY(a).setPosition(x, y, z);
    return this;
  }
  // Points counterclockwise seen from outside. kind: the material
  tri(a, b, c, col, kind = 0) {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.lengthSq() < 1e-10) return;
    n.normalize();
    const flat = Math.abs(n.y) > 0.985,
      s = flat ? v(1, 0, 0) : UP.clone().cross(n).normalize(),
      t = flat ? v(0, 0, 1) : n.clone().cross(s);
    const w = n.clone().transformDirection(this.m);
    for (const q of [a, b, c]) {
      const g = q.clone().applyMatrix4(this.m);
      this.p.push(g.x, g.y, g.z);
      this.n.push(w.x, w.y, w.z);
      this.c.push(...col);
      this.k.push(kind, this.seed);
      this.u.push(q.dot(s), q.dot(t));
    }
  }
  quad(a, b, c, d, col, kind) {
    this.tri(a, b, c, col, kind);
    this.tri(a, c, d, col, kind);
  }
  box(x0, x1, y0, y1, z0, z1, col, kind = 0, top = col, tk = kind) {
    const P = (i, j, k) => v(i ? x1 : x0, j ? y1 : y0, k ? z1 : z0);
    this.quad(P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1), col, kind);
    this.quad(P(1, 0, 0), P(0, 0, 0), P(0, 1, 0), P(1, 1, 0), col, kind);
    this.quad(P(1, 0, 1), P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), col, kind);
    this.quad(P(0, 0, 0), P(0, 0, 1), P(0, 1, 1), P(0, 1, 0), col, kind);
    this.quad(P(0, 1, 1), P(1, 1, 1), P(1, 1, 0), P(0, 1, 0), top, tk);
    this.quad(P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1), col, kind);
  }
  // A beam from a to b. w: thickness, or two of them
  bar(a, b, w, col, kind = 0, w2 = w) {
    a = v(...a);
    b = v(...b);
    const d = b.clone().sub(a).normalize(),
      s = (Math.abs(d.y) > 0.99 ? v(1, 0, 0) : UP.clone().cross(d).normalize()).multiplyScalar(w / 2),
      t = d
        .clone()
        .cross(s)
        .normalize()
        .multiplyScalar(w2 / 2),
      o = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([i, j]) => s.clone().multiplyScalar(i).addScaledVector(t, j));
    for (let i = 0; i < 4; i++) {
      const e = o[i],
        f = o[(i + 1) % 4];
      this.quad(a.clone().add(e), a.clone().add(f), b.clone().add(f), b.clone().add(e), col, kind);
    }
    this.quad(...[3, 2, 1, 0].map(i => a.clone().add(o[i])), col, kind);
    this.quad(...o.map(e => b.clone().add(e)), col, kind);
  }
  // A round log, a little crooked
  log(a, b, r0, r1, col, kind = 0, n = 7) {
    a = v(...a);
    b = v(...b);
    const d = b.clone().sub(a).normalize(),
      s = Math.abs(d.y) > 0.9 ? v(1, 0, 0) : UP.clone().cross(d).normalize(),
      t = d.clone().cross(s).normalize(),
      R = (c, r, i) =>
        c
          .clone()
          .addScaledVector(s, Math.cos((i / n) * 2 * Math.PI) * r)
          .addScaledVector(t, Math.sin((i / n) * 2 * Math.PI) * r);
    for (let i = 0; i < n; i++) this.quad(R(a, r0, i), R(a, r0, i + 1), R(b, r1, i + 1), R(b, r1, i), col, kind);
    if (n < 8) return;
    // The thick ones are closed at both ends
    for (let i = 0; i < n; i++) {
      this.tri(b, R(b, r1, i), R(b, r1, i + 1), col, kind);
      this.tri(a, R(a, r0, i + 1), R(a, r0, i), col, kind);
    }
  }
  // Turned round an upright line. prof: [radius, height, colour, kind] from the bottom up; the colour is for the band above. n: number of sides
  turn(x, z, prof, n = 12, rot = 0) {
    const P = (r, y, i) => {
      const a = rot + (i / n) * 2 * Math.PI;
      return v(x + Math.sin(a) * r, y, z + Math.cos(a) * r);
    };
    for (let j = 0; j + 1 < prof.length; j++) {
      const [r0, y0, col, kind] = prof[j],
        [r1, y1] = prof[j + 1];
      for (let i = 0; i < n; i++) {
        this.tri(P(r0, y0, i), P(r0, y0, i + 1), P(r1, y1, i + 1), col, kind);
        this.tri(P(r0, y0, i), P(r1, y1, i + 1), P(r1, y1, i), col, kind);
      }
    }
  }
  // The same with four flat sides. The radius is half a side
  square(x, z, prof) {
    this.turn(
      x,
      z,
      prof.map(([r, ...q]) => [r * Math.SQRT2, ...q]),
      4,
      Math.PI / 4,
    );
  }
  // A wall seen from the front: a to the right, h up, o towards the viewer. O: its origin, dir: angle it looks at (0 south, 90 east), in degrees
  face(O, dir) {
    return new Face(this, O, (dir * Math.PI) / 180);
  }
  mesh(mat) {
    const g = new T.BufferGeometry(),
      A = (n, a, s) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), s));
    A('position', this.p, 3);
    A('normal', this.n, 3);
    A('color', this.c, 3);
    A('aK', this.k, 2);
    A('aU', this.u, 2);
    const m = new T.Mesh(g, mat);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}
// Outlines, counterclockwise. a: middle, w: width, h: foot
export const rect = (a, w, h0, h1) => [
  [a - w / 2, h0],
  [a + w / 2, h0],
  [a + w / 2, h1],
  [a - w / 2, h1],
];
const arc = (a, h, r, t0, t1, n) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = t0 + ((t1 - t0) * i) / n;
    return [a + Math.cos(t) * r, h + Math.sin(t) * r];
  });
export const round = (a, w, h0, spring, n = 14) => [
  [a - w / 2, h0],
  [a + w / 2, h0],
  ...arc(a, spring, w / 2, 0, Math.PI, n),
];
// Pointed arch, of two arcs
export const lancet = (a, w, h0, spring, k = 1.15, n = 7) => {
  const r = w * k,
    c = r - w / 2,
    t = Math.acos(c / r);
  return [
    [a - w / 2, h0],
    [a + w / 2, h0],
    ...arc(a - c, spring, r, 0, t, n),
    ...arc(a + c, spring, r, Math.PI - t, Math.PI, n).slice(1),
  ];
};
export const ring = (a, h, r, n = 28) => arc(a, h, r, 0, 2 * Math.PI, n).slice(0, n);
// The same outline, wider by d
export const grow = (P, d) => {
  const n = P.length,
    N = i => {
      const [a, b] = [P[i % n], P[(i + 1) % n]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
    };
  return P.map((p, i) => {
    const e = N(i + n - 1),
      f = N(i),
      k = d / Math.max(0.35, 1 + e[0] * f[0] + e[1] * f[1]);
    return [p[0] + (e[0] + f[0]) * k, p[1] + (e[1] + f[1]) * k];
  });
};
export class Face {
  constructor(k, O, t) {
    Object.assign(this, { k, O: v(...O), r: v(Math.cos(t), 0, -Math.sin(t)), f: v(Math.sin(t), 0, Math.cos(t)) });
  }
  at(a, h, o = 0) {
    return this.O.clone().addScaledVector(this.r, a).addScaledVector(this.f, o).addScaledVector(UP, h);
  }
  // Flat piece with holes. deep: how far the sides of the holes go into the wall
  wall(P, H, o, col, kind = 0, deep = 0.18, side = col) {
    const V = q => q.map(p => new T.Vector2(...p)),
      A = [...P, ...H.flat()];
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(
      V(P),
      H.map(h => V([...h].reverse())),
    ).map(t => {
      const B = [...P, ...H.flatMap(h => [...h].reverse())];
      return t.map(i => B[i]);
    })) {
      const s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
        q = s > 0 ? [a, b, c] : [a, c, b];
      this.k.tri(...q.map(p => this.at(p[0], p[1], o)), col, kind);
    }
    if (deep)
      for (const h of H)
        h.forEach((p, i) => {
          const q = h[(i + 1) % h.length];
          this.k.quad(this.at(...p, o), this.at(...q, o), this.at(...q, o - deep), this.at(...p, o - deep), side, 0);
        });
    return A.length;
  }
  fill(P, o, col, kind = 0) {
    this.wall(P, [], o, col, kind, 0);
  }
  // Raised frame round an outline, from the outline to w outside it
  frame(P, w, o0, o1, col, open = false) {
    const Q = grow(P, w),
      n = P.length;
    for (let i = open ? 1 : 0; i < n; i++) {
      const j = (i + 1) % n,
        [a, b, c, d] = [P[i], P[j], Q[j], Q[i]];
      this.k.quad(this.at(...d, o1), this.at(...c, o1), this.at(...b, o1), this.at(...a, o1), col, 0);
      this.k.quad(this.at(...d, o0), this.at(...c, o0), this.at(...c, o1), this.at(...d, o1), col, 0);
      this.k.quad(this.at(...b, o0), this.at(...a, o0), this.at(...a, o1), this.at(...b, o1), col, 0);
    }
  }
  // Straight strip on the wall, w wide
  strip(a0, h0, a1, h1, w, o0, o1, col, kind = 0) {
    const l = Math.hypot(a1 - a0, h1 - h0),
      x = (-(h1 - h0) / l) * (w / 2),
      y = ((a1 - a0) / l) * (w / 2),
      P = [
        [a0 - x, h0 - y],
        [a1 - x, h1 - y],
        [a1 + x, h1 + y],
        [a0 + x, h0 + y],
      ];
    this.k.quad(...P.map(p => this.at(...p, o1)), col, kind);
    P.forEach((p, i) => {
      const q = P[(i + 1) % 4];
      this.k.quad(this.at(...p, o0), this.at(...q, o0), this.at(...q, o1), this.at(...p, o1), col, kind);
    });
  }
  block(a0, a1, h0, h1, o0, o1, col, kind = 0, top = col, tk = kind) {
    const q = (a, h, o) => this.at(a, h, o),
      k = this.k;
    k.quad(q(a0, h0, o1), q(a1, h0, o1), q(a1, h1, o1), q(a0, h1, o1), col, kind);
    k.quad(q(a1, h0, o0), q(a0, h0, o0), q(a0, h1, o0), q(a1, h1, o0), col, kind);
    k.quad(q(a1, h0, o1), q(a1, h0, o0), q(a1, h1, o0), q(a1, h1, o1), col, kind);
    k.quad(q(a0, h0, o0), q(a0, h0, o1), q(a0, h1, o1), q(a0, h1, o0), col, kind);
    k.quad(q(a0, h1, o1), q(a1, h1, o1), q(a1, h1, o0), q(a0, h1, o0), top, tk);
    k.quad(q(a0, h0, o0), q(a1, h0, o0), q(a1, h0, o1), q(a0, h0, o1), col, kind);
  }
}
