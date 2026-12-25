// The land border and Ruta 5 (data/web/lineas.json), the rivers (data/web/rios.json) and the regions and provinces (data/web/divisiones.json), loaded when asked for. Made by lineas.py
import { LineSegments2 } from '../node_modules/three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from '../node_modules/three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from '../node_modules/three/examples/jsm/lines/LineMaterial.js';
import { point, R } from './geo.mjs';
import { ARCS, ENDS } from './places.mjs';
const C = point(-36, -70); // positions are kept relative to this point, in kilometres
export const load = async f => {
  const r = await fetch('data/web/' + f);
  if (!r.ok) throw Error(f + ': ' + r.status);
  return r.json();
};
export const tools = ({ S, X }, dpr) => {
  // Also returns the points of each line, for the names
  const shape = lines => {
    const p = [],
      all = [];
    for (const l of lines) {
      let a = 0,
        b = 0,
        h = 0,
        last;
      const own = [];
      all.push(own);
      for (let i = 0; i < l.length; i += 3) {
        a += l[i];
        b += l[i + 1];
        h += l[i + 2];
        const v = point(b / 1e4, a / 1e4, (h * 5 * X.lift) / 1000),
          q = v.map((v, k) => v - C[k]);
        own.push(v);
        if (last) p.push(...last, ...q);
        last = q;
      }
    }
    return { g: new LineSegmentsGeometry().setPositions(p), all };
  };
  // The ground is drawn from points 500 m apart, or 5 km far away, so a line at the true height sinks into it here and there.
  // Lines count as up to 12 km nearer than they are, so that only large mountains and the horizon hide them. They fade with distance, as the ground does
  // marks: [length of a dash and its gap as a part of the distance to the camera, part of it that is drawn]. The length doubles in steps with distance, so that dashes look alike near and far
  const look = (m, marks) => {
    m.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader
        .replace('void main() {', 'varying float vFar;\nvoid main() {')
        .replace(
          'offset *= linewidth;',
          'offset *= linewidth*mix(1.,.5,smoothstep(250.,900.,-(position.y<.5?start.z:end.z)));',
        )
        .replace(
          'gl_Position = clip;',
          `gl_Position = clip;vFar=clip.w;
        float w=clip.w,k=max(w-min(2.+.03*w,12.),.5*w);if(w>0.)gl_Position.z=(projectionMatrix[3][2]-projectionMatrix[2][2]*k)/k*w;`,
        );
      s.fragmentShader = s.fragmentShader
        .replace('void main() {', 'varying float vFar;\nvoid main() {')
        .replace(
          'gl_FragColor = vec4( diffuseColor.rgb, alpha );',
          'gl_FragColor = vec4( diffuseColor.rgb, alpha*mix(1.,.45,smoothstep(250.,900.,vFar)*(1.-smoothstep(1200.,2500.,vFar))) );',
        );
      if (marks)
        s.fragmentShader = s.fragmentShader.replace(
          'if ( mod( vLineDistance + dashOffset, dashSize + gapSize ) > dashSize ) discard;',
          `if(fract(vLineDistance/(${marks[0].toFixed(4)}*exp2(ceil(log2(vFar)))))>${marks[1].toFixed(2)})discard;`,
        );
    };
    return m;
  };
  const line = (g, order, color, w, opacity, dash, marks) => {
    const o = new LineSegments2(
      g,
      look(
        new LineMaterial({
          color,
          linewidth: w * dpr,
          opacity,
          transparent: true,
          depthWrite: false,
          toneMapped: false,
          ...dash,
        }),
        marks,
      ),
    );
    if (dash) o.computeLineDistances();
    o.renderOrder = order;
    o.frustumCulled = false;
    o.visible = false;
    o.userData.c = C;
    S.add(o);
    return o;
  };
  return { shape, line };
};
export async function createLines(s, dpr) {
  const data = await load('lineas.json'),
    { shape, line } = tools(s, dpr),
    f = shape(data.frontera).g,
    r5 = shape(data.ruta5).g,
    boat = shape(data.ferry).g;
  return {
    frontera: [line(f, 1, 0x3a0c1c, 4.6, 0.5), line(f, 2, 0xff5f7a, 2.2, 0.95)],
    ruta5: [
      line(r5, 3, 0x1c1408, 4.6, 0.5),
      line(r5, 4, 0xffc93c, 2.2, 1),
      line(boat, 4, 0xffc93c, 2, 0.9, { dashed: true, dashSize: 0.9, gapSize: 0.9 }),
    ],
  };
}
// Arcs over the sea with their distances, for the view of the whole of Chile. Each is a great circle that rises in the middle, with its shadow on the ground
export function createArcs(s, dpr) {
  const { line } = tools(s, dpr),
    N = 96,
    arc = ({ from, to, km }, rise) => {
      const a = point(...from),
        b = point(...to),
        w = Math.acos((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / R / R);
      return Array.from({ length: N + 1 }, (_, i) => {
        const t = i / N,
          h = 1 + (4 * t * (1 - t) * km * rise + 12) / R;
        return a.map((v, k) => ((v * Math.sin((1 - t) * w) + b[k] * Math.sin(t * w)) / Math.sin(w)) * h);
      });
    },
    shape = lines =>
      new LineSegmentsGeometry().setPositions(
        lines.flatMap(l => l.slice(1).flatMap((q, i) => [...l[i], ...q].map((v, k) => v - C[k % 3]))),
      ),
    far = ARCS.filter(a => !a.own),
    own = ARCS.filter(a => a.own);
  const o = { kind: 'end', arc: 'end', rank: -4, far: 2e4 };
  return {
    arcos: [
      line(shape(far.map(a => arc(a, 0))), 1, 0x0a1f3c, 6, 1),
      line(shape(far.map(a => arc(a, 0.13))), 6, 0xffd27a, 5, 1),
      line(shape(own.map(a => arc(a, 0))), 5, 0xffffff, 4, 0.9, { dashed: true }, [0.016, 0.55]),
    ],
    names: {
      arcos: [
        ...ENDS.map(e => ({ ...o, ...e, spots: [point(e.lat, e.lon)] })),
        ...ARCS.filter(a => !a.bare).map(a => {
          const l = arc(a, a.own ? 0 : 0.13);
          return {
            ...o,
            kind: a.own ? 'km own' : 'km',
            arc: 'km',
            rank: -3,
            name: a.km.toLocaleString('es-CL', { useGrouping: 'always' }) + ' km',
            spots: (a.own ? [0.62, 0.7, 0.5] : [0.5, 0.4, 0.6, 0.3, 0.7]).map(t => l[Math.round(t * N)]),
          };
        }),
      ],
    },
  };
}
// Rivers, and where their names may stand: from the middle of each river outwards, as [x, y, z] in kilometres
export async function createRivers(s, dpr) {
  const data = await load('rios.json'),
    { shape, line } = tools(s, dpr),
    { g, all } = shape(data.map(r => r.line));
  return {
    rios: [line(g, 1, 0x04202e, 4.4, 0.5), line(g, 2, 0x5ccbff, 2.2, 1)],
    names: {
      rios: data.map((r, i) => ({
        name: r.name,
        kind: 'river',
        rank: r.big ? 0.5 : 1.2,
        far: r.big ? 800 : 400,
        spots: [0.45, 0.3, 0.6, 0.15, 0.75].map(k => all[i][Math.round(k * (all[i].length - 1))]),
      })),
    },
  };
}
// Dashed lines between regions, thin dotted ones between the provinces of a region, and where their names may stand
export async function createDivisions(s, dpr) {
  const { regiones, provincias } = await load('divisiones.json'),
    { shape, line } = tools(s, dpr),
    r = shape(regiones.lines).g,
    p = shape(provincias.lines).g,
    tags = (d, o) =>
      d.names.map(n => ({
        ...o,
        name: n.name,
        spots: n.spots.map(([lon, lat]) => point(lat, lon, (s.height(lat, lon) * s.X.lift) / 1000)),
      }));
  return {
    regiones: [line(r, 1, 0x2a0814, 5, 0.6), line(r, 2, 0xfff1dc, 2.6, 1, { dashed: true }, [0.022, 0.64])],
    provincias: [line(p, 1, 0x2a0814, 3.4, 0.4), line(p, 2, 0xfff1dc, 1.9, 0.95, { dashed: true }, [0.009, 0.45])],
    names: {
      regiones: tags(regiones, { kind: 'region', rank: -2, far: 9000 }),
      provincias: tags(provincias, { kind: 'province', rank: 1.1, far: 420 }),
    },
  };
}
