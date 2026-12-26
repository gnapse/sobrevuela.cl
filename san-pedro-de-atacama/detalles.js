// Small things that stand on the ground: the antennas of ALMA (see alma.py) and the steam of the Tatio
import { mergeGeometries } from '../node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
// Vents: the geysers of OpenStreetMap, x and z. The steam around each one is made up
const VENTS = [
  [25649, -63936],
  [25758, -63821],
  [25728, -63814],
  [25739, -63758],
  [25831, -65186],
  [24621, -62327],
];
const rnd = i => {
  const v = Math.sin(i * 127.1 + 3.7) * 43758.5453;
  return v - Math.floor(v);
};
export const createDetails = async ({ S, T, height, patch, U, noise }) => {
  const q = await fetch('data/web/alma.json');
  if (!q.ok) throw Error('alma.json: ' + q.status);
  const A = await q.json(),
    n = A.length / 3;
  // An antenna with a dish of 1: they all look at the same point of the sky, to the north and high
  const dish = new T.LatheGeometry(
      [0, 0.12, 0.24, 0.36, 0.5].map(r => new T.Vector2(r, r * r * 0.62)),
      20,
    ),
    back = new T.LatheGeometry([new T.Vector2(0.5, 0.155), new T.Vector2(0.3, -0.02), new T.Vector2(0.14, -0.12)], 14),
    eye = new T.CylinderGeometry(0.035, 0.035, 0.05, 8).translate(0, 0.42, 0),
    legs = [0, 1, 2, 3].map(i =>
      new T.CylinderGeometry(0.006, 0.006, 0.47, 4)
        .rotateZ(0.72)
        .translate(0.155, 0.27, 0)
        .rotateY((i * Math.PI) / 2),
    ),
    top = mergeGeometries([dish, back, eye, ...legs].map(g => g.toNonIndexed()))
      .rotateX(-0.62)
      .translate(0, 0.66, 0),
    foot = [
      new T.CylinderGeometry(0.16, 0.26, 0.4, 10).translate(0, 0.2, 0),
      new T.BoxGeometry(0.3, 0.34, 0.26).translate(0, 0.52, 0.06),
    ].map(g => g.toNonIndexed()),
    body = mergeGeometries([top, ...foot]);
  body.deleteAttribute('uv');
  const m = patch(new T.MeshStandardMaterial({ color: 0xf1f1ee, roughness: 0.55, side: T.DoubleSide })),
    o = new T.InstancedMesh(body, m, n),
    M = new T.Matrix4();
  for (let i = 0; i < n; i++) {
    const [x, z, d] = A.slice(i * 3, i * 3 + 3);
    o.setMatrixAt(i, M.makeScale(d, d, d).setPosition(x, height(x, z) - 0.3, z));
  }
  o.castShadow = o.receiveShadow = true;
  o.computeBoundingSphere();
  S.add(o);
  // Steam: soft puffs that rise, grow and lean with the wind
  const PUFFS = 18,
    seeds = [],
    base = [];
  VENTS.forEach(([x, z], v) => {
    for (let k = 0; k < 4; k++) {
      const s = v * 4 + k,
        a = rnd(s) * 6.28,
        r = k ? 12 + rnd(s + 50) * 45 : 0,
        X = x + Math.cos(a) * r,
        Z = z + Math.sin(a) * r;
      for (let i = 0; i < PUFFS; i++) {
        base.push(X, height(X, Z), Z);
        seeds.push(i / PUFFS + rnd(s + 90), k ? 0.45 + rnd(s + 20) * 0.4 : 1, rnd(s * PUFFS + i));
      }
    }
  });
  const g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('at', new T.InstancedBufferAttribute(new Float32Array(base), 3));
  g.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(seeds), 3));
  g.instanceCount = base.length / 3;
  const steam = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uT: U.uT, uN: { value: noise } },
      vertexShader: `attribute vec3 at,seed;uniform float uT;varying vec2 q;varying float a,s;
void main(){float t=fract(uT/16.+seed.x),h=seed.y;vec3 p=at+vec3(30.*t*t+12.*t*(seed.z-.5),44.*pow(t,.8),14.*t*(fract(seed.z*7.)-.5)-9.*t*t)*h;
float r=(3.5+24.*t)*h;vec2 c=p.xz-cameraPosition.xz;p.y+=r*.6-dot(c,c)*6.7e-8;vec4 v=viewMatrix*vec4(p,1.);v.xy+=position.xy*r;q=position.xy;s=seed.z;
a=smoothstep(0.,.08,t)*pow(1.-t,1.5)*(1.-smoothstep(9000.,16000.,-v.z));gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform sampler2D uN;uniform float uT;varying vec2 q;varying float a,s;
void main(){float n=texture2D(uN,q*.045+vec2(s*7.,s*3.-uT*.004)).r,d=1.-smoothstep(.15,1.,length(q)+(n-.5)*.9);if(d<=0.)discard;
gl_FragColor=vec4(mix(vec3(.80,.84,.90),vec3(1.),.5+.5*q.y),d*a*.3);
#include <colorspace_fragment>
}`,
    }),
  );
  steam.frustumCulled = false;
  steam.renderOrder = 3;
  S.add(steam);
};
