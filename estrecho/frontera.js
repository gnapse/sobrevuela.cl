// The borders of Chile, Bolivia and Argentina on the ground. Made by border.py
import { LineSegments2 } from '../node_modules/three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from '../node_modules/three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from '../node_modules/three/examples/jsm/lines/LineMaterial.js';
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
  const g = new LineSegmentsGeometry().setPositions(P),
    all = [
      [0x3a0c1c, 5, 0.45, 1],
      [0xff6f86, 2.4, 0.95, 2],
    ].map(([color, w, opacity, order]) => {
      const m = new LineMaterial({
        color,
        linewidth: w * dpr,
        opacity,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      });
      // The ground falls with the curve of the Earth, as in scene.js. The line counts as a little nearer than it is, so that the coarse ground does not swallow it. It fades far away
      const drop = p =>
        `vec4 ${p}=modelMatrix*vec4(instance${p == 'start' ? 'Start' : 'End'},1.);{vec2 c=${p}.xz-cameraPosition.xz;${p}.y-=dot(c,c)*6.7e-8;}${p}=viewMatrix*${p};`;
      m.onBeforeCompile = s => {
        s.vertexShader = s.vertexShader
          .replace('void main() {', 'varying float vFar;\nvoid main() {')
          .replace('vec4 start = modelViewMatrix * vec4( instanceStart, 1.0 );', drop('start'))
          .replace('vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );', drop('end'))
          .replace(
            'gl_Position = clip;',
            'gl_Position = clip;vFar=clip.w;{float w=clip.w,k=max(w-60.-.025*w,.5*w);if(w>0.)gl_Position.z=(projectionMatrix[3][2]-projectionMatrix[2][2]*k)/k*w;}',
          );
        s.fragmentShader = s.fragmentShader
          .replace('void main() {', 'varying float vFar;\nvoid main() {')
          .replace(
            'gl_FragColor = vec4( diffuseColor.rgb, alpha );',
            'gl_FragColor = vec4( diffuseColor.rgb, alpha*(1.-.6*smoothstep(25000.,90000.,vFar)*(1.-smoothstep(20000.,90000.,cameraPosition.y)))*(1.-smoothstep(130000.,230000.,vFar)*(1.-smoothstep(20000.,90000.,cameraPosition.y))) );',
          );
      };
      const o = new LineSegments2(g, m);
      o.renderOrder = order;
      o.frustumCulled = false;
      S.add(o);
      return o;
    });
  return { show: v => all.forEach(o => (o.visible = v)) };
};
