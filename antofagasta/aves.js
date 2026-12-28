// Sea birds that circle around La Portada and along the cliff. Made up: their number and their paths are ours. Two wings and a body each, moved in the shader
export const createBirds = ({ S, T, U, lite }) => {
  const n = lite ? 26 : 46,
    rnd = (
      s => () =>
        (s = (s * 16807) % 2147483647) / 2147483647
    )(7),
    P = [],
    A = [],
    B = [],
    C = [];
  // One bird, 1 m from tip to tip, nose to -z. The third number of a corner says how far out on the wing it is
  const V = [
      [0, 0, -0.26, 0],
      [0.25, 0.02, -0.1, 0.5],
      [0, 0, 0.12, 0],
      [0.25, 0.02, -0.1, 0.5],
      [0.5, 0, 0.09, 1],
      [0.2, 0.01, 0.05, 0.4],
      [0, 0, -0.26, 0],
      [0.045, -0.04, 0, 0],
      [0, 0, 0.26, 0],
    ],
    tri = V.concat(V.map(([x, y, z, w]) => [-x, y, z, w]));
  // Centres of the circles: the arch, and two points off the cliff
  const at = [
    [-3205, -15425, 30, 34],
    [-3205, -15425, 60, 26],
    [-3060, -15560, 70, 40],
    [-2990, -15200, 80, 38],
  ];
  for (let i = 0; i < n; i++) {
    const [x, z, r, y] = at[i % 4],
      size = rnd() < 0.25 ? 2 : 1.25,
      a = [x + (rnd() - 0.5) * 30, y + (rnd() - 0.3) * 26, z + (rnd() - 0.5) * 30, r * (0.7 + rnd() * 0.8)],
      b = [rnd() * 6.283, (7 + rnd() * 4) * (rnd() < 0.7 ? 1 : -1), size, rnd()],
      dark = rnd() < 0.45;
    for (const [px, py, pz, w] of tri) {
      P.push(px, py, pz);
      A.push(...a);
      B.push(...b);
      C.push(w, dark ? 1 : 0);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3));
  g.setAttribute('a', new T.BufferAttribute(new Float32Array(A), 4));
  g.setAttribute('b', new T.BufferAttribute(new Float32Array(B), 4));
  g.setAttribute('c', new T.BufferAttribute(new Float32Array(C), 2));
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: U,
      vertexShader: `attribute vec4 a,b;attribute vec2 c;uniform float uT;varying vec2 vC;
void main(){float s=sign(b.y),k=b.x+uT*b.y/a.w,rr=a.w*(1.+.25*sin(k*2.+b.w*9.));
vec3 at=vec3(a.x+cos(k)*rr,a.y+4.*sin(uT*.21+b.x*3.),a.z+sin(k)*rr);
// They beat their wings for a while and then glide
float beat=smoothstep(.1,.5,sin(uT*.5+b.w*20.)),fl=sin(uT*9.+b.x*7.)*beat*.55+.12;
vec3 p=position*b.z;p.y+=c.x*fl*b.z*.42;p.xy=mat2(.92,-.39*s,.39*s,.92)*p.xy;
vec2 f=vec2(-sin(k),cos(k))*s,r=vec2(-f.y,f.x);at.xz+=r*p.x-f*p.z;at.y+=p.y;
vC=c;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`,
      fragmentShader: `varying vec2 vC;void main(){vec3 k=mix(mix(vec3(.62,.62,.60),vec3(.06,.06,.065),smoothstep(.75,1.,vC.x)),vec3(.035,.032,.03),vC.y);gl_FragColor=vec4(k,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    }),
  );
  m.frustumCulled = false;
  S.add(m);
  // Farther than 1 km they are smaller than a pixel
  return p => (m.visible = Math.hypot(p.x + 3150, p.z + 15400, p.y) < 1100);
};
