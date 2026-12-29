// The national parks and the Ruta de los Parques: shapes from data/web/parques.json and parques*.webp (made by parques.py), cards from parques.mjs. Loaded when asked for
import { load, tools } from './lineas.js';
import { point } from './geo.mjs';
import { createCard } from '../portada/ficha.js';
import { PARKS, ROUTE } from './parques.mjs';
// paint: asks for a new picture, because the camera may be at rest
export async function createParks(s, dpr, paint, select) {
  const data = await load('parques.json'),
    { shape, line } = tools(s, dpr),
    card = createCard(),
    shapes = Object.fromEntries(data.parks.map(p => [p.id, p]));
  await s.setParks(data.maps, data.range);
  const edges = shape(data.parks.flatMap(p => p.lines)).g,
    road = shape(data.route.road).g,
    boat = shape(data.route.boat).g,
    // The edge of the park whose card is open
    mark = line(edges, 3, 0xffffff, 3.4, 1);
  let on = false,
    open = null;
  const show = (p, { at, focus, el } = {}) => {
    if (p !== ROUTE) select(p.id);
    card.show(p, {
      at,
      focus,
      onclose: inside => {
        open = null;
        mark.visible = false;
        paint();
        if (inside) el?.focus();
      },
    });
    open = p;
    const lines = shapes[p.id]?.lines;
    if (!lines) return;
    if (mark.geometry !== edges) mark.geometry.dispose();
    mark.geometry = shape(lines).g;
    mark.visible = true;
    paint();
  };
  // The areas, as rings of [longitude, latitude] with their box
  const areas = PARKS.filter(p => shapes[p.id]).map(p => ({
    p,
    rings: shapes[p.id].lines.map(l => {
      const r = [],
        b = [180, 90, -180, -90];
      for (let i = 0, x = 0, y = 0; i < l.length; i += 3) {
        const q = [(x += l[i]) / 1e4, (y += l[i + 1]) / 1e4];
        r.push(q);
        b[0] = Math.min(b[0], q[0]);
        b[1] = Math.min(b[1], q[1]);
        b[2] = Math.max(b[2], q[0]);
        b[3] = Math.max(b[3], q[1]);
      }
      return { r, b };
    }),
  }));
  // A point is in the area if a line from it to the east crosses the rings an odd number of times. That leaves out the holes
  const holds = ({ rings }, [lat, lon]) => {
    let n = false;
    for (const { r, b } of rings)
      if (lat > b[1] && lat < b[3] && lon > b[0] && lon < b[2])
        for (let i = 1; i < r.length; i++) {
          const [x, y] = r[i],
            [u, v] = r[i - 1];
          if (y > lat !== v > lat && lon < ((u - x) * (lat - y)) / (v - y) + x) n = !n;
        }
    return n;
  };
  const find = g => g && areas.find(a => holds(a, g))?.p;
  // s.height() knows nothing of the mountains of the islands, so there try a few heights
  const under = (x, y) => {
    if (!on) return null;
    const g = s.pick(x, y);
    if (!g) return null;
    const isle = s.X.islands?.some(i => Math.abs(g[0] - i.b - i.h / 2) < i.h && Math.abs(g[1] - i.a - i.w / 2) < i.w);
    return find(g) ?? (isle ? [1500, 1000, 500].map(h => find(s.pick(x, y, () => h))).find(Boolean) : null) ?? null;
  };
  const tag = (p, spots, o) => {
    const q = { name: 'PN ' + p.name, kind: 'park go', rank: 0.2, spots, over: p.over, fly: p.fly, ...o };
    q.open = e => show(p, { at: e && [e.clientX, e.clientY], focus: !e?.detail, el: q.el });
    return q;
  };
  const ground = ([lon, lat], h = s.height(lat, lon)) => point(lat, lon, (h * s.X.lift) / 1000),
    names = PARKS.flatMap(p => {
      // Rapa Nui has no ground of its own here, only its name in the view of the whole country
      if (p.id === 'rapanui') return tag(p, [point(-27.15, -109.43)], { arc: 'end', side: 'below', far: 2e4 });
      if (p.id === 'juanfernandez')
        return [
          [-78.885, -33.645],
          [-80.79, -33.77],
        ].map(q => tag(p, [ground(q, 900)], { min: 3, far: 700 }));
      // The larger the park, the further away its name shows
      const far = p.over ? 1500 : Math.min(1800, 330 + 11 * Math.sqrt(p.ha / 100));
      return tag(
        p,
        shapes[p.id].spots.map(q => ground(q)),
        { far, rank: p.ha > 1e6 ? 0.1 : 0.2 },
      );
    }),
    signs = data.route.spots.map(q =>
      tag(ROUTE, [ground(q)], { name: ROUTE.name, kind: 'route go', rank: 0.3, far: 1100 }),
    );
  // The colour inside the areas is painted with the ground, see scene.js
  const fill = {
    set visible(v) {
      on = v;
      s.showParks(v);
      if (!v && open && open !== ROUTE) card.close();
    },
  };
  const trail = [
    line(road, 4, 0x2a1002, 5, 0.55),
    line(road, 5, 0xff9440, 2.6, 1),
    line(boat, 4, 0x2a1002, 4.4, 0.4),
    line(boat, 5, 0xff9440, 2.8, 1, { dashed: true }, [0.012, 0.6]),
  ];
  const sign = {
    set visible(v) {
      if (!v && open === ROUTE) card.close();
    },
  };
  return {
    parques: [line(edges, 1, 0x0b2408, 4.6, 0.5), line(edges, 2, 0xa6f07a, 2, 0.95), fill],
    ruta: [...trail, sign],
    names: { parques: names, ruta: signs },
    under,
    // Opens the card of a park, by its id
    visit: id => show(PARKS.find(p => p.id === id)),
    // Opens the card of the park there, or closes the open one
    tap: (x, y) => {
      const p = under(x, y);
      if (p && p !== open) show(p, { at: [x, y] });
      else card.close();
    },
  };
}
