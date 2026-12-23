// Loads the heights of one fine tile and builds its ground
import { heights, patch, sampler } from './geo.mjs';
let base, X;
onmessage = async ({ data: d }) => {
  if (d.index) {
    X = d.index;
    base = sampler(d.wide, X.wide);
    return;
  }
  try {
    const q = await fetch(d.url);
    if (!q.ok) throw Error(q.status);
    const z = await heights(await q.blob(), X.grid, X.grid, X.unit),
      [w, s] = d.tile,
      n = X.grid - 1;
    const m = patch(z, X.grid, X.grid, w, s + X.h, X.w / n, X.h / n, X.lift, base, 4);
    postMessage({ id: d.id, ...m }, [m.P.buffer, m.U.buffer, m.B.buffer, m.I.buffer]);
  } catch (e) {
    postMessage({ id: d.id, error: String(e) });
  }
};
