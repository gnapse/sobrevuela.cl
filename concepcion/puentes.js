// The bridges over the Biobío and the smaller ones, piers, breakwaters and tanks. The lines come from OpenStreetMap (puentes.py). The heights are measured by eye in photos: the water passes about 9 m under the decks.
import * as T from 'three';
import { Kit } from '../portada/kit.js';
import { col } from '../portada/palafitos.js';
import { BRIDGES, TANKS, DECKS, WALLS, LINES } from './puentes.mjs';
const v = (x, y, z) => new T.Vector3(x, y, z),
  CONC = col('#b9b4a8'),
  OLD = col('#9b968c'),
  ROAD = col('#66656a'),
  PATH = col('#a39d90'),
  WHITE = col('#e9ebea'),
  STEEL = col('#cdd2d3'),
  IRON = col('#4b5256'),
  RUST = col('#7a4a36'),
  OCHRE = col('#b58a34'),
  SLEEPER = col('#5b5048'),
  ROCK = col('#7d7669'),
  BOARD = col('#8f8a80');
// Points along a line of [x, z]
export const track = line => {
  const P = line.filter((p, i) => !i || Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) > 0.3),
    D = [0];
  for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  return {
    L: D.at(-1),
    a: P[0],
    b: P.at(-1),
    // s metres from the start, o to the right
    at: (s, o, h) => {
      let i = 1;
      while (i < P.length - 1 && D[i] < s) i++;
      const [p, q] = [P[i - 1], P[i]],
        l = D[i] - D[i - 1],
        u = s - D[i - 1],
        dx = (q[0] - p[0]) / l,
        dz = (q[1] - p[1]) / l;
      return v(p[0] + dx * u - dz * o, h, p[1] + dz * u + dx * o);
    },
  };
};
// Carries a section along a line. sec(s): [o, h], open line from left to right for what is seen from above
export const loft = (k, at, sec, s0, s1, step, c, kind = 0) => {
  const n = Math.max(1, Math.round((s1 - s0) / step));
  for (let i = 0; i < n; i++) {
    const a = s0 + ((s1 - s0) * i) / n,
      b = s0 + ((s1 - s0) * (i + 1)) / n,
      P = sec(a),
      Q = sec(b);
    for (let j = 0; j + 1 < P.length; j++)
      k.quad(at(a, ...P[j]), at(a, ...P[j + 1]), at(b, ...Q[j + 1]), at(b, ...Q[j]), c, kind);
  }
};
const arr = p => p.toArray();
// How high the deck is: from its ends up to its own level, never steeper than a road
const profile = (b, L, at, height) => {
  const g = s => {
      const p = at(s, 0, 0);
      return height(p.x, p.z);
    },
    G = Array.from({ length: Math.max(3, Math.ceil(L / 12)) + 1 }, (_, i, n = Math.max(3, Math.ceil(L / 12))) =>
      g((L * i) / n),
    ),
    mid = G.slice(1, -1),
    big = L > 700,
    low = big ? [...G].sort((a, b) => a - b)[Math.floor(G.length * 0.3)] : Math.max(...mid),
    clear = b.k === 'rail' ? 9.5 : b.k === 'old' ? 7 : big ? 9 : b.k === 'foot' ? 6 : 5.8,
    top = low + clear,
    h0 = G[0] + (b.up[0] ? 5.8 : 0.1),
    h1 = G.at(-1) + (b.up[1] ? 5.8 : 0.1),
    m = b.k === 'foot' ? 0.1 : b.k === 'road' ? 0.05 : 0.018;
  return s => Math.max(h0 + ((h1 - h0) * s) / L, Math.min(top, h0 + m * s, h1 + m * (L - s)));
};
const deck = (k, at, y, L, w, t, c, top = c, step = 12) => {
  loft(k, at, s => [[-w, y(s) - t], [-w, y(s)], [w, y(s)], [w, y(s) - t]], 0, L, step, c); // prettier-ignore
  loft(k, at, s => [[w, y(s) - t], [-w, y(s) - t]], 0, L, step, c); // prettier-ignore
  if (top !== c) loft(k, at, s => [[-w + 0.7, y(s) + 0.03], [w - 0.7, y(s) + 0.03]], 0, L, step, top); // prettier-ignore
};
// Low walls or rails at both sides, as strips
const sides = (k, at, y, L, w, h, c, step = 12, lift = 0) => {
  for (const e of [-1, 1])
    for (const d of [1, -1])
      loft(
        k,
        at,
        s => (d > 0 ? [[e * w - 0.1, y(s) + lift], [e * w - 0.1, y(s) + h], [e * w + 0.1, y(s) + h]] : [[e * w + 0.1, y(s) + h], [e * w + 0.1, y(s) + lift]]), // prettier-ignore
        0,
        L,
        step,
        c,
      );
};
const road = (k, f, b, i, height) => {
  const { L, at } = track(b.p),
    foot = b.k === 'foot',
    w = foot ? Math.max(1.4, b.w / 2) : (b.w > 13 ? 9.6 : 8.2) / 2,
    // decks that lie side by side do not flicker
    lift = (i % 7) * 0.025,
    y0 = profile(b, L, at, height),
    y = s => y0(s) + lift,
    t = foot ? 0.35 : Math.min(1.7, 0.7 + L * 0.004);
  deck(k, at, y, L, w, t, CONC, foot ? PATH : ROAD, foot ? 6 : 12);
  sides(foot ? f : k, at, y, L, w - 0.1, foot ? 1.1 : 0.85, foot ? IRON : CONC, foot ? 6 : 12, foot ? 0.85 : 0);
  const gap = foot ? 24 : 32,
    n = Math.max(1, Math.round(L / gap));
  for (let j = 1; j < n; j++) {
    const s = (L * j) / n,
      p = at(s, 0, 0),
      g = height(p.x, p.z);
    if (y(s) - t - g < 2.4) continue;
    if (foot) k.log(arr(at(s, 0, g - 3)), arr(at(s, 0, y(s) - t)), 0.4, 0.4, OLD, 0, 6);
    else {
      for (const o of [-w * 0.62, w * 0.62])
        k.log(arr(at(s, o, g - 4)), arr(at(s, o, y(s) - t - 0.9)), 0.75, 0.75, OLD, 0, 8);
      k.bar(arr(at(s, -w * 0.95, y(s) - t - 0.5)), arr(at(s, w * 0.95, y(s) - t - 0.5)), 1.5, OLD, 0, 1.1);
    }
  }
  // The rusty posts of the Llacolén, with a lattice mast on each and its lamps
  if (b.n === 'Ciclovía Puente Llacolén')
    for (let s = 18; s < L - 10; s += 34) {
      const p = arr(at(s, 0, y(s)));
      k.log(p, [p[0], p[1] + 6.5, p[2]], 0.42, 0.36, RUST, 0, 4);
      f.log([p[0], p[1] + 6.5, p[2]], [p[0], p[1] + 15, p[2]], 0.16, 0.07, STEEL, 0, 4);
      f.bar(arr(at(s, -1.8, y(s) + 9)), arr(at(s, 1.8, y(s) + 9)), 0.14, STEEL);
    }
  return [at, y, L];
};
// The line of masts of the new railway bridge. One track of the map at each side of the middle
const rail = (k, f, A, height) => {
  const { L, at } = track(A.p),
    y = profile(A, L, at, height),
    W = 5.4;
  deck(k, at, y, L, W, 0.6, CONC, PATH);
  // Two steel beams under the deck, white
  for (const e of [-3.4, 3.4])
    loft(k, at, s => [[e - 0.5, y(s) - 2.3], [e - 0.5, y(s) - 0.6], [e + 0.5, y(s) - 0.6], [e + 0.5, y(s) - 2.3], [e - 0.5, y(s) - 2.3]], 0, L, 16, STEEL); // prettier-ignore
  sides(f, at, y, L, W, 1.15, STEEL, 12, 0.7);
  for (const e of [-2.1, 2.1]) {
    loft(k, at, s => [[e - 1.3, y(s) + 0.12], [e + 1.3, y(s) + 0.12]], 0, L, 16, SLEEPER); // prettier-ignore
    for (const o of [-0.8, 0.8]) f.bar(arr(at(1, e + o, y(1) + 0.24)), arr(at(L - 1, e + o, y(L - 1) + 0.24)), 0.1, STEEL);
  }
  const N = 60,
    S = L / N,
    H = 13;
  for (let i = 0; i <= N; i++) {
    const s = Math.min(L - 0.5, Math.max(0.5, i * S)),
      p = at(s, 0, 0),
      g = height(p.x, p.z);
    if (y(s) - g < 3) continue;
    k.bar(arr(at(s, -7.6, y(s) - 3.1)), arr(at(s, 7.6, y(s) - 3.1)), 3.2, CONC, 0, 1.6);
    for (const o of [-6, -2.4, 2.4, 6]) k.log(arr(at(s, o, g - 4)), arr(at(s, o, y(s) - 3.8)), 0.85, 0.85, OLD, 0, 8);
    if (i < 1 || i >= N) continue;
    for (const e of [-1, 1]) {
      const m = e * (W + 0.9),
        foot = at(s, m, y(s) - 2.2),
        head = at(s, m, y(s) + H);
      k.log(arr(foot), arr(head), 0.38, 0.2, WHITE, 0, 6);
      for (const d of [-1, 1]) {
        // The two thick tubes that go down to the piers beside, and the stays between
        k.log(arr(at(s, m, y(s) + H * 0.93)), arr(at(s + d * S * 0.5, e * (W + 0.5), y(s) - 0.4)), 0.13, 0.16, WHITE, 0, 5);
        for (const u of [0.13, 0.25, 0.37])
          f.log(arr(at(s, m, y(s) + H * (0.62 + u * 0.7))), arr(at(s + d * S * u, e * W, y(s) + 0.1)), 0.09, 0.09, WHITE, 0, 4); // prettier-ignore
        k.log(arr(at(s, m, y(s) - 2)), arr(at(s + d * S * 0.5, e * (W + 0.5), y(s) - 0.4)), 0.17, 0.17, WHITE, 0, 5);
      }
    }
  }
  const out = [];
  for (let s = 0; s < L; s += 10) out.push([...arr(at(s, 0, y(s) + H))]);
  return out.map(([x, h, z]) => [x, z, h]);
};
// The bridge of 1889: a low lattice of iron, painted ochre, on groups of thin columns
const old = (k, f, b, height) => {
  const { L, at } = track(b.p),
    y = profile(b, L, at, height),
    W = 2.3,
    D = 2.1;
  loft(k, at, s => [[-W, y(s)], [W, y(s)]], 0, L, 15.5, SLEEPER); // prettier-ignore
  loft(k, at, s => [[W, y(s) - 0.3], [-W, y(s) - 0.3]], 0, L, 15.5, SLEEPER); // prettier-ignore
  const N = Math.round(L / 15.5),
    S = L / N;
  for (let i = 0; i < N; i++) {
    const a = i * S,
      b1 = a + S;
    for (const e of [-W, W]) {
      for (const h of [0, D]) k.bar(arr(at(a, e, y(a) - h)), arr(at(b1, e, y(b1) - h)), 0.28, OCHRE);
      for (let j = 0; j < 5; j++) {
        const p = a + (S * j) / 5,
          q = a + (S * (j + 1)) / 5;
        f.bar(arr(at(p, e, y(p) - (j % 2 ? 0 : D))), arr(at(q, e, y(q) - (j % 2 ? D : 0))), 0.17, OCHRE);
        f.bar(arr(at(p, e, y(p) - (j % 2 ? D : 0))), arr(at(q, e, y(q) - (j % 2 ? 0 : D))), 0.12, OCHRE);
      }
    }
    const p = at(a, 0, 0),
      g = height(p.x, p.z);
    if (i && y(a) - D - g > 1.5) {
      for (const d of [-1.1, 1.1])
        for (const o of [-1, 1])
          k.log(arr(at(a + d, o * 2.7, g - 3)), arr(at(a + d, o * 1.9, y(a) - D)), 0.2, 0.2, OCHRE, 0, 5);
      f.bar(arr(at(a, -2.5, g + 0.8)), arr(at(a, 2, y(a) - D)), 0.14, OCHRE);
      f.bar(arr(at(a, 2.5, g + 0.8)), arr(at(a, -2, y(a) - D)), 0.14, OCHRE);
    }
    // Portals of the wires
    if (i % 4 === 2) {
      for (const o of [-W - 0.4, W + 0.4]) k.bar(arr(at(a, o, y(a) - 1)), arr(at(a, o, y(a) + 6.6)), 0.24, IRON);
      k.bar(arr(at(a, -W - 0.4, y(a) + 6.6)), arr(at(a, W + 0.4, y(a) + 6.6)), 0.24, IRON);
    }
  }
};
// An outline of the map as a slab. top and foot: altitude
const slab = (k, P, foot, top, c, side = c, kind = 0) => {
  const V = P.map(p => new T.Vector2(...p)),
    S = T.ShapeUtils.area(V) > 0 ? 1 : -1;
  for (const t of T.ShapeUtils.triangulateShape(V, [])) {
    const q = t.map(i => v(P[i][0], top, P[i][1])),
      up = (q[1].z - q[0].z) * (q[2].x - q[0].x) - (q[1].x - q[0].x) * (q[2].z - q[0].z) > 0;
    k.tri(...(up ? q : q.reverse()), c, kind);
  }
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length],
      e = [v(p[0], foot, p[1]), v(q[0], foot, q[1]), v(q[0], top, q[1]), v(p[0], top, p[1])];
    k.quad(...(S < 0 ? e : e.reverse()), side);
  });
};
export function bridges(k, f, height) {
  const solid = [];
  k.place(0, 0, 0);
  f.place(0, 0, 0);
  const R = BRIDGES.filter(b => b.k === 'rail');
  // the two tracks of the new bridge as one line, in the middle
  if (R.length === 2) {
    const [a, b] = R,
      same = Math.hypot(a.p[0][0] - b.p[0][0], a.p[0][1] - b.p[0][1]) < 100,
      q = same ? b.p : [...b.p].reverse(),
      A = track(a.p),
      B = track(q),
      n = 40,
      p = Array.from({ length: n + 1 }, (_, i) => {
        const [x, y] = [A.at((A.L * i) / n, 0, 0), B.at((B.L * i) / n, 0, 0)];
        return [(x.x + y.x) / 2, (x.z + y.z) / 2];
      });
    solid.push(...rail(k, f, { ...a, p }, height));
  }
  BRIDGES.forEach((b, i) => {
    if (b.k === 'rail') return;
    if (b.k === 'old') return old(k, f, b, height);
    const [at, y, L] = road(k, f, b, i, height);
    for (let s = 0; s < L; s += 10) {
      const p = at(s, 0, 0);
      solid.push([p.x, p.z, y(s) + 5]);
    }
  });
  return solid;
}
export function ports(k, f, height) {
  const solid = [];
  k.place(0, 0, 0);
  f.place(0, 0, 0);
  for (const P of DECKS) slab(k, P, 1.6, 3.4, BOARD, OLD);
  for (const P of WALLS) slab(k, P, -1, 3, ROCK);
  for (const [pier, line] of LINES) {
    const { L, at } = track(line),
      w = pier ? 2 : 4.5;
    if (pier) {
      loft(k, at, () => [[-w, 2.6], [-w, 3.4], [w, 3.4], [w, 2.6]], 0, L, 20, BOARD); // prettier-ignore
      for (let s = 6; s < L; s += 18) for (const o of [-1.5, 1.5]) k.log(arr(at(s, o, -2)), arr(at(s, o, 2.8)), 0.4, 0.4, OLD, 0, 5); // prettier-ignore
    } else loft(k, at, () => [[-w - 4, -1], [-w + 2, 2.8], [w - 2, 2.8], [w + 4, -1]], 0, L, 15, ROCK); // prettier-ignore
  }
  // Tanks: a white cylinder with a low cone
  for (const [x, z, r, silo] of TANKS) {
    const n = r > 15 ? 28 : 16,
      g = height(x, z),
      h = silo ? Math.max(14, r * 2) : r > 25 ? 13 : r > 12 ? 11 : 8;
    k.place(x, g, z);
    k.seed = (Math.abs(x * 7 + z) % 97) / 97;
    k.turn(0, 0, [[r, -2, WHITE, 0], [r, h, WHITE, 0], [r * 0.98, h, STEEL, 0], [0, h + r * 0.09, STEEL, 0]], n); // prettier-ignore
    solid.push([x, z, g + h + 2]);
  }
  k.seed = 0;
  return solid;
}
