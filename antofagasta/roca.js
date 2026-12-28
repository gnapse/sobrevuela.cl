// La Portada and the cliff in front of it, made by arco.py and muro.py: points with their normal and three numbers, how much sky they see, sandstone or volcanic rock, and how dark. The layers and the grain are drawn here, by height
import * as T from 'three';
export function createRock({ S, patch, lite, free }, arch, wall) {
  const mat = patch(new T.MeshLambertMaterial({ side: T.DoubleSide }), {
    v: 'attribute vec3 ro;varying vec3 vR;varying vec3 vN2;',
    vm: 'vR=ro;vN2=normal;',
    f: `varying vec3 vR;varying vec3 vN2;
float tri(vec3 p,vec3 w){return texture2D(uN,p.zy).r*w.x+texture2D(uN,p.xz).r*w.y+texture2D(uN,p.xy).r*w.z;}
vec3 trg(vec3 p,vec3 w){vec2 a=texture2D(uN,p.zy).gb-.502,b=texture2D(uN,p.xz).gb-.502,c=texture2D(uN,p.xy).gb-.502;return vec3(b.x*w.y+c.x*w.z,a.y*w.x+c.y*w.z,a.x*w.x+b.y*w.y);}
// Hardness of the beds of sandstone, by height
float bed(float y){return texture2D(uN,vec2(.37,y/23.)).r*.62+texture2D(uN,vec2(.71,y/6.1)).r*.38;}`,
    col: `float dc=length(vW-cameraPosition),px=dc*.0011;vec3 N=normalize(vN2);if(!gl_FrontFacing)N=-N;vec3 w=pow(abs(N),vec3(4.));w/=w.x+w.y+w.z;
float k1=1.-smoothstep(.12,.5,px),k2=1.-smoothstep(.5,2.4,px),k3=1.-smoothstep(2.,9.,px);
float a=tri(vW/61.,w),b=tri(vW/17.,w),c=tri(vW/4.7,w),d=tri(vW/1.3,w);
float y=vW.y+(a-.5)*2.2+(b-.5)*.7,B=bed(y),fine=texture2D(uN,vec2(a*.3,y/1.7)).r;
// Sandstone: tan and grey, with ochre beds and thin pale ones, dirt that runs down
float cru=vR.z*smoothstep(.5,.9,vR.y);
vec3 sa=mix(vec3(.330,.240,.155),vec3(.520,.430,.320),smoothstep(.30,.70,B*.7+a*.3));
sa=mix(sa,vec3(.270,.180,.110),smoothstep(.60,.74,texture2D(uN,vec2(.13,y/11.)).r)*.5);
sa*=mix(1.,.80+.40*fine,k2*.7)*mix(1.,.80+.40*b,k3)*mix(1.,.72+.56*c,k2*.7)*mix(1.,.82+.36*d,k1);
float run=texture2D(uN,vec2((vW.x+vW.z)/5.3,vW.y/61.)).r;sa*=mix(1.,.80+.34*run,(1.-w.y)*k3);
// The hard top: pale plates with dark gaps under them
float pl=tri(vW*vec3(.21,.55,.21),w),p2=tri(vW*vec3(.083,.21,.083)+.3,w);
float gap=max(smoothstep(.050,.012,abs(pl-.5))*k2,smoothstep(.045,.010,abs(p2-.5))*k3);
sa=mix(sa,vec3(.545,.465,.360)*(.70+.6*c),cru*.55);sa*=1.-gap*cru*.62*(1.-.75*smoothstep(.75,.97,N.y));
// What faces the sky is pale: sand and dust
sa=mix(sa,vec3(.520,.445,.350)*(.84+.32*c),smoothstep(.45,.85,N.y)*.75);
// Volcanic rock: nearly black where the waves reach, and pale above, under dust and what the birds leave
vec3 vo=vec3(.052,.046,.042)*(.45+1.2*b*c*2.4);float gu=smoothstep(2.6,7.2,vW.y+(b-.5)*7.+(c-.5)*3.5-vR.z*7.5);
vec3 pa=mix(vec3(.40,.315,.225),vec3(.60,.52,.415),smoothstep(.35,.65,b*.6+c*.4))*(.66+.5*c+.25*d*k1);
pa=mix(pa,vec3(.16,.115,.078),smoothstep(.60,.74,texture2D(uN,vec2((vW.x-vW.z)/19.,vW.y/47.)).r)*.5);
vo=mix(vo,pa,gu);
float s=smoothstep(.40,.60,vR.y+(c-.5)*.35);vec3 rc=mix(vo,sa,s);
// Wet by the waves
float wet=smoothstep(3.4,.8,vW.y+(b-.5)*3.);rc*=mix(1.,.38,wet);diffuseColor.rgb=rc;`,
    nor: `{vec3 g=trg(vW/17.,w)*.9*k3+trg(vW/4.7,w)*.95*k2+trg(vW/1.3,w)*.8*k1;float e=.35;g.y+=(bed(y+e)-bed(y-e))*1.6*(1.-w.y)*s*k2;
normal=normalize((viewMatrix*vec4(normalize(N-g+N*dot(g,N)),0.)).xyz);}`,
    ao: 'reflectedLight.indirectDiffuse*=vR.x*vR.x*mix(vec3(1.18,1.05,.92),vec3(1.),vR.x);reflectedLight.directDiffuse*=mix(.55,1.,vR.x);',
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
    S.add(o);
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
    add(q.P, q.N, q.C, I, h.x, h.z);
  }
  {
    const { head: h, r } = wall,
      w = h.rows,
      q = points(
        r,
        h.blocks.reduce((a, b) => a + b[0] * w, 0),
      );
    let at = 0;
    for (const [n, x, z] of h.blocks) {
      const I = new Uint16Array((n - 1) * (w - 1) * 6),
        s = a => a.slice(at * 3, (at + n * w) * 3);
      let m = 0;
      for (let i = 0; i + 1 < n; i++)
        for (let j = 0; j + 1 < w; j++) {
          const a = i * w + j;
          for (const k of [a, a + w, a + 1, a + 1, a + w, a + w + 1]) I[m++] = k;
        }
      add(s(q.P), s(q.N), s(q.C), I, x, z);
      at += n * w;
    }
  }
}
