// Metro and suburban train lines over the city, loaded when asked for. Cable cars hang from their towers. Lines that are not open yet are dashed, and wait for their own switch. Drawn over the buildings, a little above the ground: the data has no tunnel depths. Only hills hide them
import { Line2 } from '../node_modules/three/examples/jsm/lines/Line2.js';
import { LineGeometry } from '../node_modules/three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from '../node_modules/three/examples/jsm/lines/LineMaterial.js';
const get = async f => {
  const r = await fetch('data/web/' + f);
  if (!r.ok) throw Error(f + ': ' + r.status);
  return r.json();
};
// changed(stations): the list or the labels are different
// b: the switch for the future lines, in the Vista menu. Its text is in .t
export async function createMetro({ S, T, cam, height, land }, dpr, el, changed, b) {
  // The cable cars came later: data downloaded before them has no file, and the metro shows without them
  const [{ lines, stations }, cable] = await Promise.all([get('metro.json'), get('teleferico.json').catch(() => null)]),
    G = new T.Group(),
    up = 8;
  // Layer 1: the camera sees it, the captures for the reflections do not
  cam.layers.enable(1);
  const put = (o, n, g = G) => {
    o.layers.set(1);
    o.renderOrder = n;
    o.frustumCulled = false;
    g.add(o);
    return o;
  };
  // Start the depth again with the terrain alone, 12 m lower so that its coarse mesh does not cut the lines
  land.forEach((g, i) => {
    const o = new T.Mesh(g, new T.MeshBasicMaterial({ colorWrite: false, transparent: true }));
    o.position.y = -12;
    if (!i) o.onBeforeRender = r => r.clearDepth();
    put(o, i ? 9 : 8);
  });
  const line = (g, color, width, n, to, more) =>
    put(
      new Line2(
        g,
        new LineMaterial({
          color,
          linewidth: width * dpr,
          depthWrite: false,
          transparent: true,
          toneMapped: false,
          ...more,
        }),
      ),
      n,
      to,
    );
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
    },
    geo = lines.map(l => shape(l[4]));
  // The two train lines share the same track: the second one is thinner, inside the first
  lines.forEach(([k, , c], i) => {
    const t = k === 'MTR';
    if (!t) line(geo[i], 0xffffff, 7.5, 10);
    line(geo[i], '#' + c, t ? 2 : 5, t ? 12 : 11);
  });
  // Cable cars: straight from point to point, 22 m above the ground at the towers. Never closer than 6 m to the ground
  const CABLE = '00A7B5',
    hang = a => {
      const p = [],
        y = i => height(a[i], a[i + 1]) + [10, up, 22][a[i + 2]];
      for (let i = 0; i < a.length; i += 3) {
        const x = a[i],
          z = a[i + 1];
        if (i) {
          const X = a[i - 3],
            Z = a[i - 2],
            Y = y(i - 3),
            Y1 = y(i),
            n = Math.ceil(Math.hypot(x - X, z - Z) / 30);
          for (let k = 1; k < n; k++) {
            const u = X + ((x - X) * k) / n,
              v = Z + ((z - Z) * k) / n;
            p.push(u, Math.max(Y + ((Y1 - Y) * k) / n, height(u, v) + 6), v);
          }
        }
        p.push(x, y(i), z);
      }
      return new LineGeometry().setPositions(p);
    };
  for (const [, , a] of cable?.lines || []) {
    const g = hang(a);
    line(g, 0xffffff, 4.5, 10);
    line(g, '#' + CABLE, 2.5, 11);
  }
  const dot = (big, soon) => {
    const n = 64,
      c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d');
    x.beginPath();
    x.arc(32, 32, big ? 25 : 23, 0, 7);
    x.fillStyle = soon ? '#14202e' : '#fff';
    x.fill();
    x.lineWidth = big ? 11 : 9;
    x.strokeStyle = soon ? '#fff' : '#14202e';
    x.stroke();
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  };
  const P = stations.map(([name, x, z, at]) => ({
    name,
    at,
    lines: at.length,
    x,
    z,
    v: new T.Vector3(x, height(x, z) + up, z),
  }));
  const C = (cable?.stations || []).map(([name, x, z, i]) => ({
    name,
    cable: i,
    lines: 1,
    x,
    z,
    v: new T.Vector3(x, height(x, z) + up, z),
  }));
  P.push(...C);
  const dots = (l, size, map, n, to) =>
    put(
      new T.Points(
        new T.BufferGeometry().setFromPoints(l.map(p => p.v)),
        new T.PointsMaterial({
          size: size * dpr,
          sizeAttenuation: false,
          map,
          transparent: true,
          depthWrite: false,
          toneMapped: false,
        }),
      ),
      n,
      to,
    );
  for (const big of [false, true])
    dots(
      P.filter(p => p.lines > 1 === big),
      big ? 15 : 10,
      dot(big),
      big ? 14 : 13,
    );
  S.add(G);
  const badge = (k, c, t) => {
      const b = document.createElement('b');
      b.textContent = k;
      b.style.background = '#' + c;
      b.style.color = '#' + t;
      return b;
    },
    pill = i => {
      const [k, , c, t] = lines[i];
      return badge(k[0] === 'L' ? k.slice(1) : 'Tren', c, t);
    },
    gondola = () => {
      const b = badge('', CABLE, 'FFFFFF');
      b.className = 'cable';
      b.title = 'Teleférico';
      b.innerHTML =
        '<svg viewBox="0 0 16 16" aria-hidden=true><path d="M1 2.5 15 5M8 3.8V6"/><rect x="4" y="6" width="8" height="7.5" rx="2"/><path d="M4 9.5h8"/></svg>';
      return b;
    };
  for (const p of C) {
    p.el = el('station', p.name);
    p.el.prepend(gondola());
    const y = cable.lines[p.cable][1];
    if (y) {
      const s = document.createElement('small');
      s.textContent = y;
      p.el.append(s);
    }
  }
  for (const p of P.filter(p => p.at)) {
    p.el = el('station', p.name);
    const k = p.at.filter(i => lines[i][0] !== 'MTR' || p.lines === 1);
    p.el.prepend(...k.map(pill));
  }
  const legend = document.createDocumentFragment();
  lines.forEach(([k, name], i) => {
    const d = document.createElement('span');
    d.append(pill(i), k === 'MTN' ? 'a Nos' : k === 'MTR' ? 'a Rancagua' : name);
    d.className = k[0] === 'L' ? 'line' : 'train';
    legend.append(d);
  });
  for (const [name, year] of cable?.lines || []) {
    const d = document.createElement('span');
    d.append(gondola(), year ? `${name}, ${year}` : name);
    d.className = 'cable';
    legend.append(d);
  }
  // Lines that are not open yet: downloaded the first time the switch is on. Under the other lines, white with dashes of their colour. Their stations are dark dots
  const box = document.createElement('div'),
    api = { group: G, stations: P, legend },
    t = b.querySelector('.t');
  box.className = 'future';
  box.hidden = true;
  legend.append(box);
  let next = null;
  const load = async () => {
    const d = await get('metro_future.json'),
      g = new T.Group(),
      mats = [];
    g.visible = false;
    for (const [, , , c, , a] of d.lines) {
      const s = shape(a);
      line(s, 0xffffff, 6.5, 9.2, g);
      const l = line(s, '#' + c, 4.5, 9.4, g, { dashed: true, dashSize: 90, gapSize: 60 });
      l.computeLineDistances();
      mats.push(l.material);
    }
    // Dashes get longer in steps as the camera goes up, so that they look about the same size
    const o = g.children[0];
    o.onBeforeRender = function (...a) {
      const k = 2 ** Math.round(Math.log2(550 / Math.max(80, cam.position.y - height(cam.position.x, cam.position.z))));
      for (const m of mats) m.dashScale = k;
      Line2.prototype.onBeforeRender.apply(this, a);
    };
    const all = d.stations.map(([name, x, z, at, year]) => ({
        name,
        at,
        year,
        lines: at.length,
        soon: true,
        x,
        z,
        v: new T.Vector3(x, height(x, z) + up, z),
      })),
      extra = [],
      fresh = [];
    dots(all, 11, dot(false, true), 12.5, g);
    // A station that is open already gets the new lines on its own label
    for (const p of all) {
      const old = P.find(q => q.name === p.name && Math.hypot(q.x - p.x, q.z - p.z) < 700),
        pills = p.at.map(i => badge(d.lines[i][0], d.lines[i][3], d.lines[i][4]));
      if (old) {
        const e = document.createElement('i');
        e.append(...pills);
        old.el.insertBefore(e, old.el.lastChild);
        extra.push(e);
      } else {
        p.el = el('station soon', p.name);
        p.el.prepend(...pills);
        if (p.year) {
          const y = document.createElement('small');
          y.textContent = p.year;
          p.el.append(y);
        }
        fresh.push(p);
      }
    }
    for (const [k, name, years, c, t] of d.lines) {
      const s = document.createElement('span');
      s.append(badge(k, c, t), !years ? name : name.startsWith('Línea') ? years : `${name}, ${years}`);
      box.append(s);
    }
    const f = document.createElement('small');
    f.textContent = `Fechas estimadas, revisadas en ${new Date(d.checked + 'T12:00').toLocaleDateString('es-CL', { month: 'long', year: 'numeric' })}. Trazados: © colaboradores de OpenStreetMap`;
    box.append(f);
    G.add(g);
    return { g, extra, fresh };
  };
  b.onclick = async () => {
    if (b.disabled) return;
    const on = b.getAttribute('aria-pressed') !== 'true';
    if (!next) {
      b.disabled = true;
      try {
        next = await load();
      } catch (e) {
        console.error(e);
        t.textContent = 'No se pudo cargar. Probar de nuevo';
        return;
      } finally {
        b.disabled = false;
      }
      t.textContent = 'Líneas futuras';
    }
    b.setAttribute('aria-pressed', on);
    box.hidden = !on;
    next.g.visible = on;
    for (const e of next.extra) e.hidden = !on;
    api.stations = on ? [...P, ...next.fresh] : P;
    changed([...P, ...next.fresh]);
  };
  return api;
}
