// Weathered marble above the old water line, polished stone and blue bounce in the arches.
import * as T from 'three';
export function marble({ S, patch, free, lite }, arch) {
  const group = new T.Group();
  S.add(group);
  const mat = patch(new T.MeshLambertMaterial({ side: T.DoubleSide }), {
    v: 'attribute vec3 ro;varying vec3 vR;varying vec3 vN2;',
    vm: 'vR=ro;vN2=normal;',
    f: `varying vec3 vR;varying vec3 vN2;
float tri(vec3 p,vec3 w){return texture2D(uN,p.zy).r*w.x+texture2D(uN,p.xz).r*w.y+texture2D(uN,p.xy).r*w.z;}
vec3 trg(vec3 p,vec3 w){vec2 a=texture2D(uN,p.zy).gb-.502,b=texture2D(uN,p.xz).gb-.502,c=texture2D(uN,p.xy).gb-.502;return vec3(b.x*w.y+c.x*w.z,a.y*w.x+c.y*w.z,a.x*w.x+b.y*w.y);}
`,
    col: `vec3 N=normalize(vN2),w=pow(abs(N),vec3(4.));w/=dot(w,vec3(1.));
vec3 P=vW-vec3(-13500.,206.,0.);
float a=tri(P/38.,w),b=tri(P/9.,w),c=tri(P/2.8,w),d=tri(P/.65,w);
float v=P.x*.57+P.z*.39+P.y*.64+1.15*sin(.24*P.x+.2*P.z)+1.1*a+.24*b+.043*c;
float band=texture2D(uN,vec2(.2,v/5.)).r, hair=texture2D(uN,vec2(.73,v/1.8)).r;
float split=1.-smoothstep(.003,.022,abs(fract(v*.44)-.5));
float weather=smoothstep(2.5,5.,P.y+1.9*(a-.5)+b*.8);
vec3 base=mix(vec3(.15,.185,.22),vec3(.70,.72,.69),smoothstep(.25,.75,band*.62+a*.38));
base*=.58+.78*hair+.12*b;
base*=1.-.4*split;
float stains=texture2D(uN,vec2((P.x+P.z*.7)/8.,P.y/57.)).r;
vec3 skin=mix(vec3(.09,.102,.11),vec3(.48,.46,.41),smoothstep(.3,.72,a*.43+stains*.35+b*.22));
skin=mix(skin,vec3(.16,.105,.054),vR.z*smoothstep(.43,.76,b+.13*N.y));
vec3 rc=mix(base,mix(skin,base,.36),weather)*(.37+.63*c+.56*d);
rc*=mix(.48,1.,smoothstep(.01,.57,P.y));
diffuseColor.rgb=rc;`,
    nor: `vec3 grad=(trg(P/9.,w)*.76+trg(P/2.8,w)*.87+trg(P/.6,w)*.65)*(.29+1.3*weather);
normal=normalize((viewMatrix*vec4(normalize(N-grad+N*dot(grad,N)),0.)).xyz);`,
    ao: `reflectedLight.indirectDiffuse*=vR.x*vR.x;
reflectedLight.directDiffuse*=mix(.45,1.,vR.x);
float caustic=texture2D(uN,P.xz/5.+P.y*.09+uT*.025).r;
reflectedLight.indirectDiffuse+=rc*vec3(.04,.185,.255)*(1.-weather)*(.24+.85*caustic)*(.82-.6*N.y)*vR.x;`,
  });
  const add = (P, N, C, I, x, z) => {
    const g = new T.BufferGeometry(),
      at = (n, a, k, u) => g.setAttribute(n, new T.BufferAttribute(a, k, u).onUpload(free));
    at('position', P, 3);
    at('normal', N, 3, true);
    at('ro', C, 3, true);
    g.setIndex(new T.BufferAttribute(I, 1));
    g.computeBoundingSphere();
    const o = new T.Mesh(g, mat);
    o.scale.setScalar(0.02);
    o.position.set(x, 0, z);
    o.castShadow = o.receiveShadow = true;
    return o;
  };
  // n points: three places, three parts of the normal, three numbers
  const points = (r, n) => {
    const A = Array.from({ length: 6 }, () => new Int16Array(r.diff(n, 2).buffer)),
      B = Array.from({ length: 3 }, () => r.raw(n, 1)),
      P = new Int16Array(n * 3),
      N = new Int8Array(n * 3),
      C = new Uint8Array(n * 3);
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 3; k++) {
        P[i * 3 + k] = A[k][i];
        N[i * 3 + k] = A[k + 3][i];
        C[i * 3 + k] = B[k][i];
      }
    return { P, N, C };
  };
  {
    const { head: h, r } = arch,
      q = points(r, h.n),
      I = new Uint32Array(r.diff(h.m * 3, 4).buffer);
    group.add(add(q.P, q.N, q.C, I, h.x, h.z));
    // Highest stone per metre for the camera. A few patches of scrub take
    // root on upward-facing ledges, mostly at the crest.
    const heights = new Map(),
      patches = [];
    let seed = 17;
    const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < h.n; i++) {
      const x = h.x + q.P[i * 3] / 50,
        y = q.P[3 * i + 1] / 50,
        z = h.z + q.P[3 * i + 2] / 50;
      const key = Math.round(x) * 256 + Math.round(z);
      heights.set(key, Math.max(y, heights.get(key) || 0));
      if (q.N[3 * i + 1] > 84 && q.C[3 * i + 2] > 95 && rnd() < (lite ? 0.18 : 0.095)) patches.push([x, y, z]);
    }
    const count = lite ? 5 : 11;
    const bushes = new T.InstancedMesh(
      new T.IcosahedronGeometry(1, 0),
      patch(new T.MeshLambertMaterial(), {}),
      patches.length * count,
    );
    const o = new T.Object3D(),
      color = new T.Color();
    let j = 0;
    for (const [x, y, z] of patches) {
      const r = 0.085 + 0.25 * rnd(),
        t = r * (0.55 + 2.3 * rnd() ** 6);
      for (let i = 0; i < count; i++) {
        const a = 6.28 * rnd(),
          v = rnd();
        o.position.set(x + r * v * Math.sin(a), y + t * (0.1 + 0.55 * (1 - v) * rnd()), z + r * v * Math.cos(a));
        o.scale.set(r * 0.54, t * (0.25 + 0.4 * rnd()), r * 0.5);
        o.rotation.set(rnd() * 0.7, rnd() * 4, rnd() * 0.5);
        o.updateMatrix();
        bushes.setMatrixAt(j, o.matrix);
        bushes.setColorAt(j++, color.setHSL(0.18 + 0.07 * rnd(), 0.29 + 0.32 * rnd(), 0.06 + 0.15 * rnd()));
      }
    }
    bushes.castShadow = bushes.receiveShadow = true;
    group.add(bushes);
    group.roof = (x, z, fall = 2) => {
      let top = 0;
      if (Math.abs(x + 13520) > 80 || Math.abs(z + 24) > 60) return top;
      const X = Math.round(x),
        Z = Math.round(z);
      for (let i = -3; i <= 3; i++)
        for (let k = -3; k <= 3; k++)
          top = Math.max(top, (heights.get((X + i) * 256 + Z + k) || 0) - fall * Math.hypot(i, k));
      return top;
    };
  }
  group.children.forEach(o => o.layers.enable(1));
  return group;
}
