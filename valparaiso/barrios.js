import { custom } from './custom.js';
import { walks } from './gervasoni.js';
import { sectors } from '../portada/sectores.js';
import { detailsEnabled } from '../portada/detalle.js';

// East, south, half-width, half-depth. Select each footprint once even where zones overlap.
export const zones = [
  [-3220, 1510, 140, 120, 'painted'],
  [-3500, 1400, 155, 144, 'painted'],
  [-3320, 1730, 165, 112, 'painted'],
  [-3540, 1150, 183, 110, 'civic'],
  [-3690, 407, 150, 142, 'painted'],
  [-2911, 2799, 145, 134, 'painted'],
  [-430, 660, 211, 153, 'civic'],
  [-1329, 2093, 197, 135, 'civic'],
  [-3180, 1030, 180, 110, 'warehouse'],
  [2310, -847, 250, 230, 'painted'],
  [2490, -1135, 178, 150, 'apartments'],
  [2860, -1160, 214, 188, 'apartments'],
  [3200, -1810, 234, 322, 'apartments'],
  [3500, -198, 215, 192, 'civic'],
  [4270, -6580, 260, 560, 'apartments'],
];
export function collectHouse(houses, { id: [ox, oz], b, x, z, cut }, i, q) {
  const n = b.n[i],
    kind = b.k[i] >> 2,
    h = b.h[i] / 20;
  if (n < 4 || n > 20 || h < 2.5 || h > 95) return;
  const X = ox + x[q] / 20,
    Z = oz + z[q] / 20;
  if (X < -3900 || X > 4600 || Z < -7200 || Z > 3000) return;
  const zone = zones.find(([cx, cz, w, d]) => Math.abs(X - cx) < w && Math.abs(Z - cz) < d);
  if (!zone || custom.get(ox * 20 + x[q]) === oz * 20 + z[q]) return;
  // Skip bespoke stone and plain walls from heroes.py. Only generic towers get vertical bands.
  const skin = b.k[i] & 3;
  if (skin === 3 || skin === 0) return;
  const style =
    h > 15 ? (zone[0] === -1329 ? 'glass' : 'apartments') : zone[4] === 'apartments' && h < 8 ? 'civic' : zone[4];
  const modern = ['apartments', 'warehouse', 'glass'].includes(style);
  if (!modern && (n !== 4 || kind === 2)) return;
  if (modern && kind !== 0 && n !== 4) return;
  const points = Array.from({ length: n }, (_, j) => [ox + x[q + j] / 20, oz + z[q + j] / 20]);
  const length = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const w = length(points[0], points[1]),
    d = length(points[1], points[2]);
  let area = 0,
    perimeter = 0;
  for (let j = 0; j < n; j++) {
    const a = points[j],
      b = points[(j + 1) % n];
    area += a[0] * b[1] - a[1] * b[0];
    perimeter += length(a, b);
  }
  if (Math.abs(area) / 2 < Math.max(cut, 46) || perimeter > 260 || (!modern && Math.min(w, d) < 4)) return;
  houses.push({
    points,
    style,
    base: (b.z[i] + b.d[i]) / 20 - 2,
    h,
    seed: b.s[i],
    shed: kind === 3,
    pitch: kind === 3 ? (0.2 + (b.s[i] % 16) / 80) * 0.62 : kind ? 0.32 + (b.s[i] % 16) / 80 : 0,
    w,
    d,
  });
}
export function district({ T, S, cam, patch, houses, height, lite, makeBanks, station, invalidate }) {
  const material = patch(
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, shadowSide: T.BackSide }),
    {
      col: `vec2 face=vec2(vW.x+vW.z,vW.y);
 float grain=texture2D(uN,face/7.).r;
 float seam=abs(fract(vW.y*4.)-.5);
 float siding=(1.-smoothstep(.03,.09,seam))*(1.-smoothstep(.08,.23,fwidth(vW.y)));
 diffuseColor.rgb*=.81+.22*grain+.13*texture2D(uN,vW.xz/17.).r-.14*siding;`,
    },
  );
  const budget = (lite ? 20 : 60) * 1e6;
  const cache = sectors({
    T,
    S,
    cam,
    material,
    houses,
    lite,
    invalidate,
    limit: budget - 3000000,
    workerURL: new URL('./detail.worker.js', import.meta.url),
  });
  let enabled = detailsEnabled,
    street,
    shrubs,
    extra = 0;
  station(enabled);
  function release() {
    if (!street) return;
    S.remove(street, shrubs);
    street.geometry.dispose();
    shrubs.dispose();
    street = shrubs = null;
    extra = 0;
    invalidate();
  }
  function update(p, target) {
    if (!enabled) return;
    cache.update(target);
    const d = Math.hypot(p[0] + 3220, p[1] - 55, p[2] - 1510);
    if (d < 460 && !street) {
      street = walks(T, patch, height, lite, material);
      shrubs = makeBanks();
      extra =
        Object.values(street.geometry.attributes).reduce((n, a) => n + a.array.byteLength, 0) +
        shrubs.instanceMatrix.array.byteLength +
        shrubs.instanceColor.array.byteLength;
      S.add(street, shrubs);
      invalidate();
    }
    const show = d < 460;
    if (street && street.visible !== show) {
      street.visible = shrubs.visible = d < 460;
      invalidate();
    }
    if (d > 730) release();
  }
  return {
    update,
    get enabled() {
      return enabled;
    },
    get pending() {
      return cache.pending;
    },
    get stats() {
      return { ...cache.stats, extra, budget };
    },
    setEnabled(value) {
      enabled = value;
      station(value);
      if (!value) {
        cache.clear();
        release();
      }
      invalidate();
    },
  };
}
