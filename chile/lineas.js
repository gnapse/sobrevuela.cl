// The land border and Ruta 5, from data/web/lineas.json, loaded when one of them is asked for. Made by lineas.py
import { LineSegments2 } from '../node_modules/three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from '../node_modules/three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from '../node_modules/three/examples/jsm/lines/LineMaterial.js';
import { point } from './geo.mjs';
const C = point(-36, -70); // positions are kept relative to this point, in kilometres
export async function createLines({ S, X }, dpr) {
  const r = await fetch('data/web/lineas.json');
  if (!r.ok) throw Error('lineas.json: ' + r.status);
  const data = await r.json();
  const shape = lines => {
    const p = [];
    for (const l of lines) {
      let a = 0,
        b = 0,
        h = 0,
        last;
      for (let i = 0; i < l.length; i += 3) {
        a += l[i];
        b += l[i + 1];
        h += l[i + 2];
        const q = point(b / 1e4, a / 1e4, (h * 5 * X.lift) / 1000).map((v, k) => v - C[k]);
        if (last) p.push(...last, ...q);
        last = q;
      }
    }
    return new LineSegmentsGeometry().setPositions(p);
  };
  // The ground is drawn from points 500 m apart, or 5 km far away, so a line at the true height sinks into it here and there.
  // Lines count as up to 12 km nearer than they are, so that only large mountains and the horizon hide them. They fade with distance, as the ground does
  const look = m => {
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
    };
    return m;
  };
  const line = (g, order, color, w, opacity, dash) => {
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
  const f = shape(data.frontera),
    r5 = shape(data.ruta5),
    boat = shape(data.ferry);
  return {
    frontera: [line(f, 1, 0x3a0c1c, 4.6, 0.5), line(f, 2, 0xff5f7a, 2.2, 0.95)],
    ruta5: [
      line(r5, 3, 0x1c1408, 4.6, 0.5),
      line(r5, 4, 0xffc93c, 2.2, 1),
      line(boat, 4, 0xffc93c, 2, 0.9, { dashed: true, dashSize: 0.9, gapSize: 0.9 }),
    ],
  };
}
