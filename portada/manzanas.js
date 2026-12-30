import { unpack } from './unpack.js';
import { detailsEnabled } from './detalle.js';
import { sectors } from './sectores.js';

// For buildings.bin with tile-local heights. The first corner belongs to at most one zone.
// Filter before copying a footprint, while the base renderer already walks its vertices.
function neighbourhoods(zones, profile) {
  if (!detailsEnabled) return null;
  const houses = [];
  function collect({ id: [ox, y0, oz], b, x, z, cut }, i, q) {
    const skin = b.k[i] & 3,
      n = b.n[i],
      roof = b.k[i] >> 2;
    if (!skin || n < 4 || n > 32) return;
    const X = ox + x[q] / 20,
      Z = oz + z[q] / 20;
    let zone;
    for (const area of zones) {
      if (Math.abs(X - area.x) < area.dx && Math.abs(Z - area.z) < area.dz) {
        zone = area;
        break;
      }
    }
    if (!zone) return;
    const style = profile(zone, skin, roof, n);
    if (!style) return;
    let area = 0;
    for (let j = 0; j < n; j++) {
      const a = q + j,
        c = q + ((j + 1) % n);
      area += x[a] * z[c] - x[c] * z[a];
    }
    if (Math.abs(area) / 800 < Math.max(cut, zone.minArea ?? 45)) return;
    const points = Array.from({ length: n }, (_, j) => [ox + x[q + j] / 20, oz + z[q + j] / 20]);
    const span = j => Math.hypot(points[j + 1][0] - points[j][0], points[j + 1][1] - points[j][1]);
    const w = span(0),
      d = span(1),
      h = b.h[i] / 20,
      seed = b.s[i];
    if (h < 2.5 || (style === 'timber' && (Math.min(w, d) < 4 || Math.max(w, d) > 38))) return;
    const house = {
      points,
      base: y0 + (b.z[i] + b.d[i]) / 20,
      h,
      seed,
      w,
      d,
      style,
    };

    // Match the slope and 30 cm roof overhang in build.worker.js.
    if (style === 'coast') house.reach = 2;
    if (style === 'timber') {
      house.rise = (d / 2) * (d > 16 ? 0.17 : 0.4 + (seed % 16) / 60);
      house.overhang = 0.3;
    }
    houses.push(house);
  }
  return {
    collect,
    attach({ T, patch, lite, ...scene }) {
      return sectors({
        ...scene,
        T,
        lite,
        houses,
        limit: (lite ? 6 : 16) * 1e6,
        batchSize: 3,
        material: patch(new T.MeshLambertMaterial()),
      });
    },
  };
}

function southern(zone, skin, roof, n) {
  if (skin === 3) return zone.shops;
  if (skin === 2) return 'slab';
  if (n === 4 && roof === 1) return 'timber';
}

// The base geometry and the optional detail must use the same offsets and mobile area cutoff.
export async function cityBlocks({
  T,
  S,
  cam,
  patch,
  lite,
  plan,
  tasks,
  grids = [],
  houses,
  facade,
  mark,
  ground,
  free,
  progress,
  buildURL,
  workerURL,
  zones,
  profile = southern,
  cutoff = () => 45,
  invalidate,
}) {
  const neighbourhood = zones && neighbourhoods(zones, profile);
  const blocks = [];

  function outlines({ head, r }, first) {
    const BT = head.tiles,
      nb = BT.reduce((a, t) => a + t[0], 0),
      np = BT.reduce((a, t) => a + t[1], 0),
      B = { n: r.raw(nb, 1), z: r.diff(nb, 2), d: r.raw(nb, 2), h: r.raw(nb, 2) };
    for (const k of ['k', 'wr', 'wg', 'wb', 'tr', 'tg', 'tb', 's']) B[k] = Uint8Array.from(r.raw(nb, 1));
    const X = r.diff(np, 2),
      Y = r.diff(np, 2);
    let b0 = 0,
      p0 = 0;
    const jobs = BT.map(([n, p, ox, oz, y0]) => {
      const b = {};
      for (const k in B) b[k] = B[k].slice(b0, b0 + n);
      const j = {
        trim: first && !!houses,
        id: [ox, y0, oz],
        b,
        x: X.slice(p0, p0 + p),
        z: Y.slice(p0, p0 + p),
        cut: lite ? cutoff(ox, oz) : 0,
      };
      const markRoof = first && mark && !head.rest;
      if (ground || (first && neighbourhood) || markRoof)
        for (let i = 0, q = 0; i < n; i++) {
          const end = q + b.n[i];
          // Small towns can fit both the base and its trim to the active terrain grid.
          if (ground) {
            let low = Infinity,
              sum = 0;
            for (let k = q; k < end; k++) {
              const y = 20 * (ground(ox + j.x[k] / 20, oz + j.z[k] / 20) - y0);
              sum += y;
              low = Math.min(low, y);
            }
            b.z[i] = Math.max(0, Math.floor(low) - 20);
            b.d[i] = Math.round(sum / b.n[i]) - b.z[i];
          }
          if (first) neighbourhood?.collect(j, i, q);
          if (markRoof) {
            const y = y0 + (b.z[i] + b.d[i] + b.h[i]) / 20;
            for (let k = q; k < end; k++) mark(ox + j.x[k] / 20, oz + j.z[k] / 20, y);
          }
          q = end;
        }
      b0 += n;
      p0 += p;
      return j;
    }).sort((a, b) => b.x.length - a.x.length);
    if (head.rest)
      for (const grid of grids) {
        const heights = r.raw(grid.a.length, 2);
        for (let i = 0; i < grid.a.length; i++) grid.a[i] = heights[i] / 20;
      }
    return jobs;
  }
  function place(d) {
    const g = new T.BufferGeometry(),
      at = (n, A, k, z) => g.setAttribute(n, new T.BufferAttribute(A, k, z).onUpload(free));
    at('position', d.P, 4);
    at('normal', d.N, 4, true);
    at('fuv', d.F, 2);
    at('bc', d.C, 4, true);
    g.setIndex(new T.BufferAttribute(d.I, 1).onUpload(free));
    const c = new T.Vector3((d.lo[0] + d.hi[0]) / 2, (d.lo[1] + d.hi[1]) / 2, (d.lo[2] + d.hi[2]) / 2);
    g.boundingSphere = new T.Sphere(c, Math.hypot(...d.hi.map((v, i) => v - d.lo[i])) / 2);
    const o = new T.Mesh(g, facade);
    o.castShadow = o.receiveShadow = true;
    o.scale.setScalar(0.05);
    o.position.set(...d.id);
    S.add(o);
    blocks.push(o);
  }
  async function run(jobs, consume) {
    const w = new Worker(buildURL, { type: 'module' });
    try {
      for (let j; (j = jobs.shift()); ) {
        const d = await new Promise((done, fail) => {
          w.onmessage = e => done(e.data);
          w.onerror = e => fail(Error('building worker: ' + e.message));
          w.postMessage(j, [j.x.buffer, j.z.buffer]);
        });
        consume(d);
      }
    } finally {
      w.terminate();
    }
  }
  const jobs = outlines(plan, true),
    count = jobs.length;
  let built = 0;
  const crew = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
  await Promise.all(
    Array.from({ length: crew }, () =>
      run(jobs, d => {
        progress?.(0.6 + 0.37 * (++built / count), 'Construyendo los edificios…');
        if (d.houses?.length) houses.push(...d.houses);
        if (d.I.length) place(d);
      }),
    ),
  );
  for (const [name, x, z] of plan.head.rest ?? [])
    tasks.push({
      name,
      x,
      z,
      async prepare() {
        const response = await fetch('data/web/' + name);
        if (!response.ok) throw Error(name + ': ' + response.status);
        const group = outlines(await unpack(await response.blob()), false),
          operations = [];
        // The lake has thousands of very small tiles. Batch by geometry size as
        // well as tile count, keeping the scene unchanged until the group succeeds.
        let batch = [],
          vertices = 0;
        await run(group, d => {
          if (!d.I.length) return;
          if (!batch.length || batch.length >= 24 || vertices > 12000) {
            const meshes = [];
            operations.push({ apply: () => meshes.forEach(place) });
            batch = meshes;
            vertices = 0;
          }
          batch.push(d);
          vertices += d.P.length / 4;
        });
        return operations;
      },
    });
  progress?.(0.98, 'Preparando la vista…');
  const detail = neighbourhood?.attach({ T, S, cam, patch, lite, workerURL, invalidate });
  return { blocks, detail };
}
