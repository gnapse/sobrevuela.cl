// Cycle lanes over the city and the stations of Bike Santiago near the camera, loaded when asked for. The stations stand where OpenStreetMap has them. Their names and how many bikes they have come from the live service, and the layer works without it
import { LineSegments2 } from '../node_modules/three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from '../node_modules/three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from '../node_modules/three/examples/jsm/lines/LineMaterial.js';
const LIVE = 'https://santiago.publicbikesystem.net/ube/gbfs/v1/en/station_',
  FAR = 1500; // metres from the camera to the last station shown
// news(text): the live numbers have changed, or are gone
export async function createBikes({ S, T, cam, height, land }, dpr, el, news) {
  const r = await fetch('data/web/ciclovias.json');
  if (!r.ok) throw Error('ciclovias.json: ' + r.status);
  const { lines, stations } = await r.json(),
    G = new T.Group(),
    up = 5;
  cam.layers.enable(1);
  const put = (o, n) => {
    o.layers.set(1);
    o.renderOrder = n;
    o.frustumCulled = false;
    G.add(o);
    return o;
  };
  // Depth of the terrain alone, 12 m lower, so that only hills hide the lines, as with the metro
  land.forEach((g, i) => {
    const o = new T.Mesh(g, new T.MeshBasicMaterial({ colorWrite: false, transparent: true }));
    o.position.y = -12;
    if (!i) o.onBeforeRender = r => r.clearDepth();
    put(o, i ? 9 : 8);
  });
  // One mesh for all the lines of a kind
  const p = [[], []];
  for (const [k, ...a] of lines) {
    let X, Y, Z;
    for (let i = 0; i < a.length; i += 2) {
      const n = i ? Math.ceil(Math.hypot(a[i] - a[i - 2], a[i + 1] - a[i - 1]) / 40) : 1;
      for (let j = i ? 1 : n; j <= n; j++) {
        const x = i ? a[i - 2] + ((a[i] - a[i - 2]) * j) / n : a[0],
          z = i ? a[i - 1] + ((a[i + 1] - a[i - 1]) * j) / n : a[1],
          y = height(x, z) + up;
        if (i) p[k].push(X, Y, Z, x, y, z);
        [X, Y, Z] = [x, y, z];
      }
    }
  }
  const mat = (color, w, opacity) =>
      new LineMaterial({ color, linewidth: w * dpr, opacity, depthWrite: false, transparent: true, toneMapped: false }),
    // Apart from the cars, and only painted
    [a, b] = p.map(l => new LineSegmentsGeometry().setPositions(l));
  put(new LineSegments2(b, mat(0x10261f, 3.2, 0.4)), 10);
  put(new LineSegments2(b, mat(0xff9f45, 1.5, 0.9)), 10.1);
  put(new LineSegments2(a, mat(0x10261f, 3.8, 0.4)), 10.2);
  put(new LineSegments2(a, mat(0x4df0a8, 2, 0.9)), 10.3);
  const n = 64,
    c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d');
  x.arc(32, 32, 27, 0, 7);
  x.fillStyle = '#0f7a52';
  x.fill();
  x.lineWidth = 6;
  x.strokeStyle = '#fff';
  x.stroke();
  // A bicycle
  x.lineWidth = 4;
  x.lineJoin = 'round';
  x.beginPath();
  for (const u of [21, 43]) {
    x.moveTo(u + 7, 38);
    x.arc(u, 38, 7, 0, 7);
  }
  x.moveTo(21, 38);
  x.lineTo(27, 25);
  x.lineTo(39, 25);
  x.lineTo(31, 38);
  x.lineTo(21, 38);
  x.moveTo(31, 38);
  x.lineTo(26, 22);
  x.moveTo(43, 38);
  x.lineTo(38, 20);
  x.lineTo(43, 20);
  x.stroke();
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const P = stations.map(([x, z, lat, lon]) => {
    const e = el('bici', ''),
      b = document.createElement('b'),
      t = document.createElement('i');
    b.hidden = true;
    t.textContent = 'Bike Santiago';
    e.append(b, t);
    return { x, z, lat, lon, el: e, b, t, v: new T.Vector3(x, height(x, z) + 9, z) };
  });
  const dots = new T.PointsMaterial({
    size: 19 * dpr,
    sizeAttenuation: false,
    map,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  // Far stations are moved out of the picture
  dots.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace(
      '#include <fog_vertex>',
      `#include <fog_vertex>\nif(length(mvPosition.xyz)>${FAR}.)gl_Position=vec4(0.,0.,2.,1.);`,
    );
  };
  put(new T.Points(new T.BufferGeometry().setFromPoints(P.map(p => p.v)), dots), 11);
  S.add(G);
  // The live numbers, once a minute while the layer is on
  let busy = false,
    names = null;
  const ask = async () => {
    if (busy || !G.visible || document.hidden) return;
    busy = true;
    let text = 'Bike Santiago: sin datos en vivo';
    try {
      const get = async f => {
        const r = await fetch(LIVE + f, {
          signal: AbortSignal.timeout(8000),
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
        });
        if (!r.ok) throw Error(r.status);
        return (await r.json()).data.stations;
      };
      const [info, status] = await Promise.all([names ?? get('information'), get('status')]),
        now = new Map(status.map(s => [s.station_id, s]));
      if (!names) {
        names = info;
        // Each station of the service goes to the nearest one on the map
        for (const s of info) {
          let m = 150,
            q = null;
          for (const p of P) {
            const d = Math.hypot((p.lon - s.lon) * 92900, (p.lat - s.lat) * 110900);
            if (d < m && d < (p.off ?? 1e9)) {
              m = d;
              q = p;
            }
          }
          if (q) {
            q.off = m;
            q.id = s.station_id;
            q.t.textContent = s.name.split(' - ').pop().trim();
          }
        }
      }
      let sum = 0;
      for (const s of status) sum += s.num_bikes_available || 0;
      for (const p of P) {
        const n = now.get(p.id)?.num_bikes_available;
        p.b.hidden = !Number.isInteger(n);
        if (!p.b.hidden) p.b.textContent = n;
      }
      text = `Bike Santiago: ${sum.toLocaleString('es-CL')} bicicletas libres ahora`;
    } catch {
      for (const p of P) p.b.hidden = true;
    }
    for (const p of P) p.w = 0;
    busy = false;
    news(text);
  };
  setInterval(ask, 60000);
  return { group: G, stations: P, far: FAR, ask };
}
