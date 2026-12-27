// The layer of Ruta 5, the Pan-American highway: its line on the ground, from data/web/ruta5.json. Loaded the first time it is asked for
import { drawLines } from '../estrecho-magallanes/linea.js';
const STEP = 60; // metres between two points, so that the line follows the ground
export async function createRoute(s, dpr) {
  const r = await fetch('data/web/ruta5.json');
  if (!r.ok) throw Error('ruta5.json: ' + r.status);
  const P = [],
    // Over the river of Gamboa it goes on the bridge, 4.8 m over the water
    at = (x, z) => [x, Math.max(s.height(x, z), 4.8) + 1.2, z];
  for (const l of await r.json())
    for (let i = 0; i + 3 < l.length; i += 2) {
      const [x, z, u, w] = l.slice(i, i + 4),
        n = Math.max(1, Math.ceil(Math.hypot(u - x, w - z) / STEP));
      for (let j = 0; j < n; j++)
        P.push(
          ...at(x + ((u - x) * j) / n, z + ((w - z) * j) / n),
          ...at(x + ((u - x) * (j + 1)) / n, z + ((w - z) * (j + 1)) / n),
        );
    }
  const o = drawLines(
    s.scene,
    P,
    [
      [0x1c1408, 5.4, 0.5, 6],
      [0xffc93c, 2.6, 1, 7],
    ],
    dpr,
    6,
  );
  return on => o.forEach(l => (l.visible = on));
}
