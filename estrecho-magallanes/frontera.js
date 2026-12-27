// The borders of Chile, Bolivia and Argentina on the ground. Made by border.py
import { drawLines } from './linea.js';
export const createBorder = async ({ S, height }, dpr) => {
  const q = await fetch('data/web/frontera.json');
  if (!q.ok) throw Error('frontera.json: ' + q.status);
  const P = [];
  for (const l of await q.json())
    for (let i = 0, a; i < l.length; i += 2) {
      const b = [l[i], height(l[i], l[i + 1]) + 12, l[i + 1]];
      if (a) P.push(...a, ...b);
      a = b;
    }
  const all = drawLines(
    S,
    P,
    [
      [0x3a0c1c, 5, 0.45, 1],
      [0xff6f86, 2.4, 0.95, 2],
    ],
    dpr,
  );
  return { show: v => all.forEach(o => (o.visible = v)) };
};
