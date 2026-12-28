// The great earthquakes, from terremotos.mjs, with the zones that broke from data/web/terremotos.json (made by terremotos.py). Loaded when asked for
// Many zones cover the same coast, so all of them together would be one long stain. A bar at sea per earthquake shows how long its zone is, and only one zone is painted: that of the chosen earthquake, or while there is none, one near the middle of the view
import { load, tools } from './lineas.js';
import { point } from './geo.mjs';
import { TERREMOTOS } from './terremotos.mjs';
// A picture of how strongly to paint each place of a zone, 0 to 255. A measured zone is even, with a clear edge. An estimated one fades out over FADE km at its sides, and over the whole part of its length that is in doubt
const FADE = 38,
  KM = 111.2;
// A point is in the zone if a line from it to the east crosses the ring an odd number of times
const inside = (ring, [lat, lon]) => {
  let n = false;
  for (let j = 1; j < ring.length; j++) {
    const [x, y] = ring[j],
      [u, v] = ring[j - 1];
    if (y > lat !== v > lat && lon < ((u - x) * (lat - y)) / (v - y) + x) n = !n;
  }
  return n;
};
const picture = ({ ring, core, most, edge }) => {
  const xs = ring.map(p => p[0]),
    ys = ring.map(p => p[1]),
    k = Math.cos(((core[0] + core[1]) / 2) * (Math.PI / 180)),
    west = Math.min(...xs) - 0.3,
    south = Math.min(...ys) - 0.3,
    w = Math.max(...xs) + 0.3 - west,
    h = Math.max(...ys) + 0.3 - south,
    px = edge ? 2.5 : 5, // km per pixel
    W = Math.ceil((w * k * KM) / px),
    H = Math.ceil((h * KM) / px),
    data = new Uint8Array(W * H),
    soft = v => {
      const t = Math.min(1, Math.max(0, v));
      return t * t * (3 - 2 * t);
    };
  for (let r = 0, i = 0; r < H; r++)
    for (let c = 0; c < W; c++, i++) {
      const lon = west + ((c + 0.5) / W) * w,
        lat = south + ((r + 0.5) / H) * h;
      let d = 1e9;
      for (let j = 1; j < ring.length; j++) {
        const [x, y] = ring[j],
          [u, v] = ring[j - 1],
          ax = (u - x) * k,
          ay = v - y,
          bx = (lon - x) * k,
          by = lat - y,
          t = Math.min(1, Math.max(0, (bx * ax + by * ay) / (ax * ax + ay * ay || 1)));
        d = Math.min(d, (bx - ax * t) ** 2 + (by - ay * t) ** 2);
      }
      d = Math.sqrt(d) * (inside(ring, [lat, lon]) ? KM : -KM);
      data[i] =
        255 *
        (edge
          ? soft((d + 1.5) / 3)
          : soft(d / FADE + 0.5) *
            soft((lat - most[0]) / Math.max(0.4, core[0] - most[0])) *
            soft((most[1] - lat) / Math.max(0.4, most[1] - core[1])));
    }
  return { data, W, H, box: [west, south, w, h] };
};
// paint: asks for a new picture, because the camera may be at rest. pts: the points of puntos.js, which also draws the epicentres
export async function createQuakes(s, dpr, pts, paint, select) {
  const data = await load('terremotos.json'),
    { shape, line } = tools(s, dpr),
    shapes = Object.fromEntries(data.map(q => [q.id, q])),
    sure = shape(data.flatMap(q => q.bar)).g,
    doubt = shape(data.flatMap(q => q.more ?? [])).g,
    // The bar and the edge of the chosen one
    marks = [line(sure, 5, 0xffffff, 5.4, 1), line(doubt, 5, 0xffffff, 4.4, 1, { dashed: true }, [0.012, 0.5])],
    edges = line(sure, 3, 0xffffff, 2.6, 0.95);
  // One at a time, so that the flight goes on
  for (const z of data) {
    z.picture = picture(z);
    await new Promise(f => setTimeout(f));
  }
  let chosen = null, // by the visitor
    shown = null,
    names = [];
  const put = (o, lines) => {
    if (o.geometry !== sure && o.geometry !== doubt) o.geometry.dispose();
    o.visible = !!lines?.length;
    if (!o.visible) return;
    o.geometry = shape(lines).g;
    if (o === marks[1]) o.computeLineDistances();
  };
  const show = q => {
    if (q === shown) return;
    shown = q;
    const z = shapes[q?.id];
    s.showZone(z?.picture ?? null);
    for (const m of names) m.el?.classList.toggle('sel', !!q && m.quake === q.id);
    put(marks[0], z?.bar);
    put(marks[1], z?.more);
    put(edges, z?.edge && [z.edge]);
    paint();
  };
  const choose = q => show((chosen = q));
  const layer = pts.add({
    points: TERREMOTOS.map(q => ({ ...q, z: s.height(q.lat, q.lon), look: q.about ? 'guess' : '' })),
    kind: 'quake',
    title: q => `${q.year} · M ${q.size}`,
    // Closing the card leaves the zone painted, so that it can be seen without the card
    onshow: q => {
      select(q.id);
      choose(TERREMOTOS.find(t => t.id === q.id));
    },
  });
  for (const m of layer.names) m.quake = m.point.data.id;
  // The points of each bar on the sphere, for its name and for a touch
  const bars = data.map(q => ({
    q: TERREMOTOS.find(t => t.id === q.id),
    lines: shape([q.bar[0], ...(q.more ?? [])]).all,
  }));
  const lengths = bars.map(({ q, lines: [l] }) => ({
    name: q.short,
    quake: q.id,
    note: q.length,
    kind: 'length go',
    bar: true,
    rank: 0.3,
    far: 2e4,
    side: 'left',
    spots: [0.5, 0.35, 0.65, 0.2, 0.8, 0.05, 0.95].map(k => l[Math.round(k * (l.length - 1))]),
    open: () => pts.open(q.id),
  }));
  names = [...layer.names, ...lengths];
  const near = (x, y, r) => {
    let best = null;
    for (const { q, lines } of bars)
      for (const l of lines) {
        let a = null;
        for (const p of l) {
          const v = s.project(p),
            b = v && [((v[0] + 1) / 2) * innerWidth, ((1 - v[1]) / 2) * innerHeight];
          if (a && b) {
            const dx = b[0] - a[0],
              dy = b[1] - a[1],
              t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))),
              d = Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y);
            if (d < r) {
              r = d;
              best = q;
            }
          }
          a = b;
        }
      }
    return best;
  };
  const zone = (x, y) => {
    const g = shapes[shown?.id] && s.pick(x, y);
    return g && inside(shapes[shown.id].ring, g) ? shown : null;
  };
  let on = false;
  const all = {
    set visible(v) {
      on = v;
      if (!v) choose(null);
    },
  };
  // Those that take turns while the camera moves along the country. Without the two that share their coast with others of the same length or less
  const turns = bars.map(b => b.q).filter(q => !['valparaiso1730', 'valparaiso1906'].includes(q.id)),
    off = (q, lat) => Math.abs((shapes[q.id].core[0] + shapes[q.id].core[1]) / 2 - lat);
  return {
    terremotos: [
      ...layer.objects,
      line(sure, 1, 0x1d0620, 7, 0.6),
      line(sure, 2, 0xff8be8, 3.8, 1),
      line(doubt, 1, 0x1d0620, 5, 0.25),
      line(doubt, 2, 0xff8be8, 3.4, 1, { dashed: true }, [0.012, 0.5]),
      all,
    ],
    names: { terremotos: names },
    // The earthquake whose bar or painted zone is there
    near: (x, y, r) => (on ? (near(x, y, r) ?? zone(x, y)) : null),
    // Opens the card of an earthquake, by its id
    visit: pts.open,
    // Opens the card of the earthquake there, or closes the open one
    tap: (x, y, r) => {
      const q = near(x, y, r) ?? zone(x, y);
      if (q && !pts.isOpen(q.id)) pts.open(q.id);
      else pts.close();
    },
    // Chooses one, or none, without its card
    choose: id => choose(TERREMOTOS.find(q => q.id === id) ?? null),
    // lat: the latitude in the middle of the view
    follow: lat => {
      if (on && !chosen) show(turns.reduce((a, b) => (off(b, lat) < off(a, lat) ? b : a)));
    },
  };
}
