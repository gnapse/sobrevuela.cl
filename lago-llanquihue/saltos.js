// The falls of Petrohué: the water, the mist, the walks over the lava and the trees around. Their places come from saltos.py; the rock is one more square of the ground
export function createFalls({ S, T, patch, height, lite, free, U, noise, SKY }, { head, r }) {
  const g = head.water,
    n = g.rows * g.cols,
    Z = r.grid(g.rows, g.cols, g.unit),
    on = r.raw(n, 1),
    fo = r.raw(n, 1),
    ux = r.raw(n, 1),
    uz = r.raw(n, 1),
    k = head.trees,
    trees = { x: r.raw(k, 2), z: r.raw(k, 2), h: r.raw(k, 1), t: r.raw(k, 1) };
  // --- Water. q: which way it goes, how white it is
  const at = new Int32Array(n).fill(-1),
    P = [],
    Q = [],
    N = [],
    I = [],
    y = (i, j) => Z[Math.min(g.rows - 1, Math.max(0, i)) * g.cols + Math.min(g.cols - 1, Math.max(0, j))];
  const put = (i, j) => {
    const a = i * g.cols + j;
    if (at[a] < 0) {
      at[a] = P.length / 3;
      P.push(g.x0 + j * g.step, Z[a] + g.base, g.z0 + i * g.step);
      const nx = (y(i, j - 1) - y(i, j + 1)) / (2 * g.step),
        nz = (y(i - 1, j) - y(i + 1, j)) / (2 * g.step),
        l = Math.hypot(nx, 1, nz);
      N.push(nx / l, 1 / l, nz / l);
      Q.push((ux[a] - 128) / 79, (uz[a] - 128) / 79, fo[a] / 255);
    }
    return at[a];
  };
  for (let i = 0; i + 1 < g.rows; i++)
    for (let j = 0; j + 1 < g.cols; j++) {
      const a = i * g.cols + j;
      if (!(on[a] && on[a + 1] && on[a + g.cols] && on[a + g.cols + 1])) continue;
      const [A, B, C, E] = [put(i, j), put(i, j + 1), put(i + 1, j), put(i + 1, j + 1)];
      I.push(A, C, B, B, C, E);
    }
  const G = new T.BufferGeometry();
  G.setAttribute('position', new T.Float32BufferAttribute(P, 3).onUpload(free));
  G.setAttribute('normal', new T.Float32BufferAttribute(N, 3).onUpload(free));
  G.setAttribute('q', new T.Float32BufferAttribute(Q, 3).onUpload(free));
  G.setIndex(I);
  G.computeBoundingSphere();
  const m = patch(new T.MeshLambertMaterial(), {
    v: 'attribute vec3 q;varying vec3 vQ;varying vec3 vS;',
    vm: 'vQ=q;vS=normal;',
    f: `varying vec3 vQ;varying vec3 vS;float fm=0.;vec3 wn;
// The pattern goes with the water: two copies, half a turn apart, so that the stretch never shows
vec4 run(vec2 p,vec2 v,float s,float sp){float an=s*1.7,cs=cos(an),sn=sin(an);mat2 M=mat2(cs,sn,-sn,cs);p=M*p;v=M*v;p+=(texture2D(uN,p/(s*2.7)).gb-.5)*s*.45;float a=fract(uT*sp),b=fract(uT*sp+.5);vec4 A=texture2D(uN,(p-v*(a-.5)*s*.55)/s),B=texture2D(uN,(p-v*(b-.5)*s*.55)/s+.37);return mix(A,B,abs(a-.5)*2.);}`,
    col: `vec2 v=vQ.xy;float dc=length(vW-cameraPosition),st=1.-vS.y,sp=length(v);vec2 dv=v/max(sp,.05);
// Streaks along the current
vec2 al=vec2(dot(vW.xz,dv),dot(vW.xz,vec2(-dv.y,dv.x)));
vec4 r1=run(vW.xz,v,17.,.22),r2=run(vW.xz,v,5.3,.45),r3=run(vW.xz,v,1.9,.9);
// On the drop the water falls: long threads that run down
float fall=smoothstep(.05,.30,st);float th=texture2D(uN,vec2((vW.x*.8+vW.z*.6)/3.7,vW.y/16.+uT*.55)).r*.6+texture2D(uN,vec2((vW.x*.8+vW.z*.6)/1.3,vW.y/9.+uT*.8)).r*.4;
float pt=r1.r*.45+r2.r*.35+r3.r*.20;float f=vQ.z;
fm=smoothstep(.70-f*.80,1.02-f*.62,pt);fm=mix(fm,.55+.6*th,fall*smoothstep(.2,.5,f));fm=clamp(fm*smoothstep(.02,.18,f),0.,1.);
// Air in the water makes it pale and milky; deep and calm it is dark blue-green
vec3 deep=vec3(.012,.066,.070),milk=vec3(.115,.31,.315);vec3 c=mix(deep,milk,clamp(f*1.15+.25*(r1.r-.5)+.10,0.,1.));
diffuseColor.rgb=mix(c,vec3(.70,.77,.79)*(.62+.34*r2.r+.34*r3.r),fm);`,
    nor: `float ch=smoothstep(.1,.8,vQ.z)*.6+.25*clamp(sp,0.,1.)+.12;vec2 wq2=((r1.gb-.5)*.55+(r2.gb-.5)*.7+(r3.gb-.5)*.55*(1.-smoothstep(150.,600.,dc)))*ch;wn=normalize(normalize(vS)+vec3(-wq2.x,0.,-wq2.y));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);`,
    em: `{vec3 V=normalize(cameraPosition-vW);float F=.02+.98*pow(1.-max(dot(wn,V),.05),5.);vec3 R=reflect(-V,wn);R.y=abs(R.y)+.03;vec3 h=normalize(V+uSun);float gl=pow(max(dot(wn,h),0.),220.)*2.2;outgoingLight=mix(outgoingLight,skyc(normalize(R))*.5,min(F,.5)*(1.-fm))+vec3(1.,.95,.85)*gl*(1.-fm);}`,
  });
  const water = new T.Mesh(G, m);
  water.receiveShadow = true;
  S.add(water);
  // --- Mist where the water lands: soft round clouds that rise and fade
  const mist = [];
  const rnd = i => {
    const s = Math.sin(i * 127.1) * 43758.5453;
    return s - Math.floor(s);
  };
  const L = head.lip;
  for (let i = 1; i + 1 < L.length; i++) {
    const [x0, z0] = L[i],
      [x1, z1] = L[i + 1],
      l = Math.hypot(x1 - x0, z1 - z0),
      big = x0 > 3960 ? 1 : 0.45;
    // to the pool, across the edge
    const ox = -(z1 - z0) / l,
      oz = (x1 - x0) / l;
    for (let j = 0; j < l * (lite ? 0.35 : 0.8) * (0.5 + big); j++) {
      const t = rnd(i * 31 + j),
        d = 4 + 9 * rnd(i * 17 + j * 3 + 1);
      mist.push(
        x0 + (x1 - x0) * t + ox * d,
        115 + 1.5 * rnd(j + 5),
        z0 + (z1 - z0) * t + oz * d,
        big,
        rnd(i * 7 + j * 11),
      );
    }
  }
  const k2 = mist.length / 5,
    mg = new T.InstancedBufferGeometry();
  mg.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  mg.setIndex([0, 1, 2, 0, 2, 3]);
  const A = new Float32Array(k2 * 3),
    B = new Float32Array(k2 * 2);
  for (let i = 0; i < k2; i++) {
    A.set(mist.slice(i * 5, i * 5 + 3), i * 3);
    B.set(mist.slice(i * 5 + 3, i * 5 + 5), i * 2);
  }
  mg.setAttribute('aP', new T.InstancedBufferAttribute(A, 3));
  mg.setAttribute('aB', new T.InstancedBufferAttribute(B, 2));
  mg.instanceCount = k2;
  mg.boundingSphere = new T.Sphere(new T.Vector3(3950, 118, 7690), 90);
  const spray = new T.Mesh(
    mg,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ...U, uN: { value: noise } },
      vertexShader: `attribute vec3 aP;attribute vec2 aB;uniform float uT;varying vec2 u;varying float a;varying float e;void main(){float t=fract(uT*.11+aB.y);u=position.xy;e=aB.y;a=smoothstep(0.,.2,t)*(1.-t)*aB.x;vec3 p=aP+vec3(1.5*t,t*7.*aB.x,3.*t);
vec4 v=viewMatrix*vec4(p,1.);v.xy+=position.xy*(2.2+5.*t)*(.6+aB.x*.6);gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform sampler2D uN;uniform float uT;varying vec2 u;varying float a;varying float e;void main(){float d=length(u),n=texture2D(uN,u*.14+e*7.+uT*.01).r;float k=smoothstep(1.,.1,d+(n-.5)*.9)*a*.30;if(k<.004)discard;gl_FragColor=vec4(vec3(.86,.92,.96),k);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    }),
  );
  spray.renderOrder = 5;
  S.add(spray);
  // --- Walks of concrete over the lava, with rails
  const wp = [],
    wn = [],
    bar = (a, b, w, h, lift) => {
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        sx = (-(b[1] - a[1]) / d) * (w / 2),
        sz = ((b[0] - a[0]) / d) * (w / 2),
        q = (p, s, u) => [p[0] + sx * s, p[2] + lift + u, p[1] + sz * s],
        face = (A, B, C, D) => {
          const n = new T.Vector3()
            .crossVectors(
              new T.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]),
              new T.Vector3(C[0] - A[0], C[1] - A[1], C[2] - A[2]),
            )
            .normalize();
          for (const v of [A, B, C, A, C, D]) {
            wp.push(...v);
            wn.push(n.x, n.y, n.z);
          }
        };
      face(q(a, -1, 0), q(a, 1, 0), q(b, 1, 0), q(b, -1, 0));
      face(q(a, 1, 0), q(a, -1, 0), q(a, -1, -h), q(a, 1, -h));
      face(q(a, 1, 0), q(a, 1, -h), q(b, 1, -h), q(b, 1, 0));
      face(q(b, -1, 0), q(b, -1, -h), q(a, -1, -h), q(a, -1, 0));
      face(q(b, 1, 0), q(b, 1, -h), q(b, -1, -h), q(b, -1, 0));
    };
  for (const w of head.walks)
    for (let i = 0; i + 1 < w.length; i++) {
      const [a, b] = [w[i], w[i + 1]],
        d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        o = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
      bar(a, b, 2.2, 0.3, 0);
      for (const s of [-1.05, 1.05]) {
        const p = [a, b].map(v => [v[0] + o[0] * s, v[1] + o[1] * s, v[2]]);
        for (const h of [1.1, 0.75, 0.4]) bar(p[0], p[1], 0.05, 0.05, h);
        bar(
          p[0],
          [p[0][0] + ((b[0] - a[0]) / d) * 0.07, p[0][1] + ((b[1] - a[1]) / d) * 0.07, p[0][2]],
          0.07,
          1.1,
          1.1,
        );
      }
    }
  const wg = new T.BufferGeometry();
  wg.setAttribute('position', new T.Float32BufferAttribute(wp, 3));
  wg.setAttribute('normal', new T.Float32BufferAttribute(wn, 3));
  const walk = new T.Mesh(
    wg,
    patch(new T.MeshLambertMaterial({ side: T.DoubleSide }), {
      col: 'diffuseColor.rgb=vec3(.20,.17,.14)*(.8+.4*texture2D(uN,vW.xz/2.).r);',
    }),
  );
  walk.castShadow = walk.receiveShadow = true;
  S.add(walk);
  return {
    trees,
    x0: g.x0,
    z0: g.z0,
    step(p, px) {
      const d = Math.hypot(p.x - 3950, p.z - 7690);
      spray.visible = d < 2500;
      walk.visible = 1 / (d * px) > 0.3;
      return false;
    },
  };
}
