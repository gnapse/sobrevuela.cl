// Borders between the districts, loaded when asked for. Drawn over the buildings, a little above the ground, as the metro lines are. Only hills hide them
import { Line2 } from '../node_modules/three/examples/jsm/lines/Line2.js';
import { LineGeometry } from '../node_modules/three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from '../node_modules/three/examples/jsm/lines/LineMaterial.js';
export async function createBorders({ S, T, cam, height, land }, dpr) {
  const r = await fetch('data/web/comunas.json');
  if (!r.ok) throw Error('comunas.json: ' + r.status);
  const { lines } = await r.json(),
    G = new T.Group(),
    up = 6;
  cam.layers.enable(1);
  const put = (o, n) => {
    o.layers.set(1);
    o.renderOrder = n;
    o.frustumCulled = false;
    G.add(o);
    return o;
  };
  // Depth of the terrain alone, 12 m lower, before the lines. The metro does the same again after them
  land.forEach((g, i) => {
    const o = new T.Mesh(g, new T.MeshBasicMaterial({ colorWrite: false, transparent: true }));
    o.position.y = -12;
    if (!i) o.onBeforeRender = r => r.clearDepth();
    put(o, i ? 6 : 5);
  });
  const shape = a => {
    const p = [];
    for (let i = 0; i < a.length; i += 2) {
      const x = a[i],
        z = a[i + 1];
      if (i) {
        const X = a[i - 2],
          Z = a[i - 1],
          n = Math.ceil(Math.hypot(x - X, z - Z) / 60);
        for (let k = 1; k < n; k++) {
          const u = X + ((x - X) * k) / n,
            v = Z + ((z - Z) * k) / n;
          p.push(u, height(u, v) + up, v);
        }
      }
      p.push(x, height(x, z) + up, z);
    }
    return new LineGeometry().setPositions(p);
  };
  const mat = (color, w, opacity) =>
    new LineMaterial({ color, linewidth: w * dpr, opacity, depthWrite: false, transparent: true, toneMapped: false });
  const dark = mat(0x14202e, 4.5, 0.45),
    light = mat(0xffe9b0, 2, 0.95);
  for (const a of lines) {
    const g = shape(a);
    put(new Line2(g, dark), 6.5);
    put(new Line2(g, light), 6.6);
  }
  // Fade out near the ground: gone below 600 m above it, full from 1400 m. Close up a border mostly runs along a street and only covers it
  const o = G.children[0],
    f = o.onBeforeRender;
  o.onBeforeRender = (...a) => {
    const p = cam.position,
      k = Math.min(1, Math.max(0, (p.y - height(p.x, p.z) - 600) / 800));
    dark.opacity = 0.45 * k;
    light.opacity = 0.95 * k;
    f(...a);
  };
  S.add(G);
  return { group: G };
}
