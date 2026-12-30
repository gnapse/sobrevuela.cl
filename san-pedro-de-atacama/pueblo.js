import { cityBlocks } from '../portada/manzanas.js';
import { createWoods } from '../portada/bosque.js';
import { vegetation } from '../portada/vegetacion.js';
import { oasis } from '../portada/templado.js';
import { earthen } from '../portada/adobe.js';
import { background } from '../portada/progreso.js';
import { unpack, unpackRaw } from '../portada/unpackraw.js';
import { church } from './iglesia.js';

// World bounds of the two street masks in town.py.
export const streets = [5024, -3648, 2048, 3584];
export const ayllus = [3744, -384, 3328, 4224];

// The oasis widens at Larache and narrows again along the road to Séquitor.
export const distance = (x, z) =>
  Math.min(
    Math.hypot(x - 6010, z + 1110),
    430 + Math.hypot(x - 6040, Math.max(z + 1450, -3280 - z, 0)),
    430 + Math.hypot(Math.max(4400 - x, x - 6560, 0), Math.max(-120 - z, z - 850, 0)),
    430 + Math.hypot(Math.max(4270 - x, x - 5410, 0), Math.max(620 - z, z - 3210, 0)),
  );

// The salt range relief interprets shadows as slopes. Average out roof and tree shadows
// on the oasis floor before sampling heights or building the terrain meshes.
export function smoothTown(g, heights) {
  const { step, x0, z0, cols } = g;
  const r = Math.round(48 / step);
  const start = Math.floor((ayllus[0] - x0) / step),
    width = cols - start;
  const first = Math.floor((streets[1] - z0) / step),
    rows = Math.ceil((ayllus[1] + ayllus[3] - streets[1]) / step);
  const temp = new Float32Array(width * rows);
  for (let i = 0; i < rows; i++) {
    const offset = (first + i) * cols + start;
    let sum = 0;
    for (let j = 0; j <= r * 2; j++) sum += heights[offset + j];
    for (let j = r; j < width - r - 1; j++) {
      temp[i * width + j] = sum / (2 * r + 1);
      sum += heights[offset + j + r + 1] - heights[offset + j - r];
    }
  }
  for (let j = r; j < width - r - 1; j++) {
    let sum = 0;
    for (let i = 0; i <= r * 2; i++) sum += temp[i * width + j];
    for (let i = r; i < rows - r - 1; i++) {
      const k = (first + i) * cols + start + j;
      // Keep the slopes west of the town and around Quitor intact.
      const inset = Math.min(i, rows - 1 - i, j, width - 1 - j) * step;
      const corner = Math.max(x0 + (start + j) * step - 4850, z0 + (first + i) * step - ayllus[1]);
      const fade = Math.max(0, Math.min(1, (Math.min(inset, corner) - r * step) / 140));
      heights[k] += (sum / (2 * r + 1) - heights[k]) * fade;
      sum += temp[(i + r + 1) * width + j] - temp[(i - r) * width + j];
    }
  }
}

export function town({ T, S, cam, R, lite, patch, height, free, ex }) {
  const group = new T.Group();
  S.add(group);
  let queue,
    detail,
    plant,
    shadows = false;
  function start() {
    const task = (name, prepare) => ({
      name,
      x: 6010,
      z: -1110,
      async prepare() {
        const response = await fetch('data/web/' + name);
        if (!response.ok) throw Error(name + ': ' + response.status);
        return [{ apply: await prepare(await response.blob()) }];
      },
    });
    const tasks = [
      task('buildings.bin', async blob => {
        // A failed base worker must not leave half a town behind on retry.
        const blocks = new T.Group();
        const result = await cityBlocks({
          T,
          S: blocks,
          cam,
          patch,
          lite,
          free,
          ground: height,
          plan: await unpack(blob),
          facade: patch(new T.MeshLambertMaterial(), earthen),
          buildURL: new URL('./build.worker.js', import.meta.url),
          workerURL: new URL('./detail.worker.js', import.meta.url),
          // town.py has already filtered small footprints. Keep every house that survives the mobile cutoff.
          zones: [streets, ayllus].map(([west, north, w, d]) => ({
            x: west + w / 2,
            z: north + d / 2,
            dx: w / 2,
            dz: d / 2,
            minArea: 0,
          })),
          profile: (_zone, skin, roof) => (skin === 1 ? (roof === 3 ? 'adobe-shed' : 'adobe') : null),
          cutoff: (x, z) => (distance(x + 200, z + 200) < 420 ? 0 : 28),
          invalidate: () => {
            shadows = true;
          },
        });
        return () => {
          group.add(blocks);
          detail = result.detail;
        };
      }),
      task(lite ? 'streets-m.bin' : 'streets.bin', async blob => {
        const bytes = await unpackRaw(blob),
          step = lite ? 2 : 1,
          split = (streets[2] * streets[3]) / (step * step);
        if (bytes.length !== split + (ayllus[2] * ayllus[3]) / (4 * step * step)) throw Error('Invalid street grid');
        function texture(data, bounds, scale) {
          const mask = new T.DataTexture(data, bounds[2] / scale, bounds[3] / scale, T.RedFormat);
          mask.magFilter = T.LinearFilter;
          mask.minFilter = T.LinearMipmapLinearFilter;
          mask.generateMipmaps = true;
          mask.needsUpdate = true;
          return mask;
        }
        return () => {
          ex.uStreets.value = texture(bytes.subarray(0, split), streets, step);
          ex.uLanes.value = texture(bytes.subarray(split), ayllus, step * 2);
        };
      }),
    ];
    if (vegetation)
      tasks.push(
        task('trees.bin', async blob => {
          const own = await unpack(blob);
          const none = { head: { x0: 0, z0: 0, step: 10 }, available: () => false };
          const step = createWoods({ S: group, T, patch, height, lite }, none, own, ex, oasis);
          return () => {
            plant = step;
          };
        }),
      );
    group.add(church({ T, height, patch }));
    queue = background(tasks, lite, cam, R);
  }
  return {
    visit(x, z, d) {
      if (!queue && d < 4900 && distance(x, z) < 2450) start();
      return queue?.step({ x, z }) || detail?.pending || plant?.busy;
    },
    update(target) {
      if (!queue) return;
      const p = cam.position;
      group.visible = Math.hypot(distance(p.x, p.z), p.y - 2440) < 5500;
      detail?.update(target);
      if (plant?.(p, cam.fov) || (shadows && !detail?.pending)) {
        R.shadowMap.needsUpdate = true;
        shadows = false;
      }
    },
    get detail() {
      return detail;
    },
    get moving() {
      return !!((queue && !queue.done) || detail?.pending || plant?.busy);
    },
  };
}
