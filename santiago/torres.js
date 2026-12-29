// Only primary outlines. Landmarks, courtyards, lift housings and buildings skipped by
// the base worker must never acquire a second façade. Coordinates use a 400 m datum.
const zones = [
  [360, -200, 930, 590], // Costanera, Sanhattan and El Golf
  [1450, -230, 380, 340],
  [2930, -1560, 410, 370], // Parque Araucano
  [-4020, 2550, 570, 530], // central blocks
  [-3180, 2310, 390, 390], // Lastarria and Bellas Artes
  [-2470, 2260, 260, 260], // Baquedano
];
export function tower(out, { at, b, x, z, rings }, i, p, r) {
  const h = b.h[i] / 20,
    n = rings[r];
  if (h < 14 || b.m[i] || b.k[i] === 2 || b.n[i] !== 1 || n < 4 || n > 28) return;
  const X = at[0] + x[p] / 20,
    Z = at[1] + z[p] / 20;
  if (!zones.some(([cx, cz, w, d]) => Math.abs(X - cx) < w && Math.abs(Z - cz) < d)) return;
  const points = Array.from({ length: n }, (_, j) => [at[0] + x[p + j] / 20, at[1] + z[p + j] / 20]);
  const xs = points.map(v => v[0]),
    zs = points.map(v => v[1]);
  const w = Math.max(...xs) - Math.min(...xs),
    d = Math.max(...zs) - Math.min(...zs);
  if (Math.min(w, d) < 7 || Math.max(w, d) > 110) return;
  out.push({
    points,
    w,
    d,
    h,
    base: 400 + b.z[i] / 20,
    seed: b.u[i],
    style: b.k[i] === 1 ? 'curtain' : 'office',
    reach: h >= 45 && X > -1000 ? 3.6 : h >= 32 ? 1.8 : 1,
  });
}
