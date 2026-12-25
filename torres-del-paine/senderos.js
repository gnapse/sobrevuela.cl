// The two trails, drawn on the ground. data/web/senderos.json is made by trails.py and loads when a trail is asked for
import { LineSegments2 } from '../node_modules/three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from '../node_modules/three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from '../node_modules/three/examples/jsm/lines/LineMaterial.js';
import { TRAILS } from './senderos.mjs';
const STEP = 14, // metres between points, so that the line follows the ground
  UP = 4;
export async function createTrails(s, dpr) {
  const r = await fetch('data/web/senderos.json');
  if (!r.ok) throw Error('senderos.json: ' + r.status);
  const data = await r.json(),
    out = {};
  const shape = lines => {
    const p = [];
    for (const l of lines) {
      let x = l[0],
        z = l[1],
        last = [x, s.height(x, z) + UP, z];
      for (let i = 2; i < l.length; i += 2) {
        const n = Math.max(1, Math.ceil(Math.hypot(l[i], l[i + 1]) / STEP));
        for (let k = 1; k <= n; k++) {
          const a = x + (l[i] * k) / n,
            b = z + (l[i + 1] * k) / n,
            q = [a, s.height(a, b) + UP, b];
          p.push(...last, ...q);
          last = q;
        }
        x += l[i];
        z += l[i + 1];
      }
    }
    return new LineSegmentsGeometry().setPositions(p);
  };
  // Far away the ground is drawn with fewer points and a line sinks into it, so lines count as a little nearer than they are: only real hills hide them. The ground falls with the curve of the Earth, and so do they
  const line = (g, color, w, opacity, order) => {
    const m = new LineMaterial({
      color,
      linewidth: w * dpr,
      opacity,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    m.onBeforeCompile = q => {
      q.vertexShader = q.vertexShader
        .replace(
          'void main() {',
          'vec3 fall(vec3 p){vec2 d=p.xz-cameraPosition.xz;p.y-=dot(d,d)*6.7e-8;return p;}\nvoid main() {',
        )
        .replace('vec4( instanceStart, 1.0 )', 'vec4( fall(instanceStart), 1.0 )')
        .replace('vec4( instanceEnd, 1.0 )', 'vec4( fall(instanceEnd), 1.0 )')
        .replace(
          'gl_Position = clip;',
          'gl_Position = clip;float w=clip.w,k=max(w-min(6.+.03*w,260.),.5*w);if(w>0.)gl_Position.z=(projectionMatrix[3][2]-projectionMatrix[2][2]*k)/k*w;',
        );
    };
    const o = new LineSegments2(g, m);
    o.renderOrder = order;
    o.frustumCulled = false;
    o.visible = false;
    s.S.add(o);
    return o;
  };
  // The W goes over the O where they share the way
  for (const [k, n] of [
    ['o', 1],
    ['w', 3],
  ]) {
    const g = shape(data[k]),
      wide = k === 'o' ? 1.6 : 0;
    out[k] = [line(g, 0x1a0f05, 5 + wide, 0.55, n), line(g, TRAILS[k].color, 2.8 + wide, 1, n + 1)];
  }
  return out;
}
