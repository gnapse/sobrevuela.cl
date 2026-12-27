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
vec4 run(vec2 p,vec2 v,float s,float sp){float an=s*1.7,cs=cos(an),sn=sin(an);mat2 M=mat2(cs,sn,-sn,cs);p=M*p;v=M*v;p+=(texture2D(uN,p/(s*2.7)).gb-.5)*s*.45;float a=fract(uT*sp),b=fract(uT*sp+.5);vec4 A=texture2D(uN,(p-v*(a-.5)*s*.55)/s),B=texture2D(uN,(p-v*(b-.5)*s*.55)/s+.37);return mix(A,B,abs(a-.5)*2.);}
// White threads: where the noise crosses its middle
float lace(vec4 r,float w){return 1.-smoothstep(0.,w,abs(r.r-.5));}`,
    col: `vec2 v=vQ.xy;float dc=length(vW-cameraPosition),st=1.-vS.y,sp=length(v);vec2 dv=v/max(sp,.05);
// Streaks along the current
vec2 al=vec2(dot(vW.xz,dv),dot(vW.xz,vec2(-dv.y,dv.x)));
vec4 r1=run(vW.xz,v,17.,.22),r2=run(vW.xz,v,5.3,.45),r3=run(vW.xz,v,1.9,.9);
// On the drop the water falls: long threads that run down
float fall=smoothstep(.05,.30,st);float th=texture2D(uN,vec2((vW.x*.8+vW.z*.6)/3.7,vW.y/16.+uT*.55)).r*.6+texture2D(uN,vec2((vW.x*.8+vW.z*.6)/1.3,vW.y/9.+uT*.8)).r*.4;
float pt=r1.r*.45+r2.r*.35+r3.r*.20;float f=vQ.z;
float body=smoothstep(.56,.98,f*1.02+(pt-.5)*1.1),thr=max(lace(r1,.05),lace(r2,.07)*.7)*smoothstep(.34,.6,r3.r+f*.25)*smoothstep(.05,.45,f)*smoothstep(.46,.66,r1.r*.75+f*.42);fm=max(body,thr*.8);fm=mix(fm,.55+.6*th,fall*smoothstep(.2,.5,f));fm=clamp(fm*smoothstep(.02,.18,f),0.,1.);
// Air in the water makes it pale and milky; deep and calm it is dark blue-green
vec3 deep=vec3(.007,.044,.049),milk=vec3(.095,.285,.285);vec3 c=mix(deep,milk,clamp(smoothstep(.0,.75,f)+.45*(r1.r-.5)*smoothstep(0.,.2,f)+.06,0.,1.));
diffuseColor.rgb=mix(c,vec3(.70,.77,.79)*(.62+.34*r2.r+.34*r3.r),fm);`,
    nor: `float ch=smoothstep(.1,.8,vQ.z)*.6+.35*clamp(sp,0.,1.)+.18;vec2 wq2=((r1.gb-.5)*.55+(r2.gb-.5)*.7+(r3.gb-.5)*.8*(1.-smoothstep(150.,600.,dc)))*ch;wn=normalize(normalize(vS)+vec3(-wq2.x,0.,-wq2.y));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);`,
    em: `{vec3 V=normalize(cameraPosition-vW);float F=.02+.98*pow(1.-max(dot(wn,V),.05),5.);vec3 R=reflect(-V,wn);R.y=abs(R.y)+.03;vec3 h=normalize(V+uSun);float gl=pow(max(dot(wn,h),0.),220.)*2.2;outgoingLight=mix(outgoingLight,skyc(normalize(R))*.5,min(F,.5)*(1.-fm))+vec3(1.,.95,.85)*gl*(1.-fm);}`,
  });
  const water = new T.Mesh(G, m);
  water.receiveShadow = true;
  S.add(water);
  // --- The fall itself: sheets of water in the air over the edge, one in front of the other. st: metres along the edge, seconds since the water left it
  const rnd = i => {
      const s = Math.sin(i * 127.1) * 43758.5453;
      return s - Math.floor(s);
    },
    L = head.lip,
    lvl = (x, z) => {
      const c = (x - g.x0) / g.step,
        q = (z - g.z0) / g.step,
        j = Math.floor(c),
        i = Math.floor(q),
        u = c - j,
        v = q - i;
      return (
        g.base + (y(i, j) * (1 - u) + y(i, j + 1) * u) * (1 - v) + (y(i + 1, j) * (1 - u) + y(i + 1, j + 1) * u) * v
      );
    },
    // One place on the edge: which way is out, from what height it falls and to which, and whether a rock stands there
    lip = L.map(([x, z], i) => {
      const [x0, z0] = L[Math.max(0, i - 3)],
        [x1, z1] = L[Math.min(L.length - 1, i + 3)],
        l = Math.hypot(x1 - x0, z1 - z0),
        ox = -(z1 - z0) / l,
        oz = (x1 - x0) / l,
        top = lvl(x - ox * 0.5, z - oz * 0.5),
        low = lvl(x + ox * 9, z + oz * 9);
      return { x, z, ox, oz, top, low, dry: height(x, z) > top - 0.4, end: Math.min(i, L.length - 1 - i) < 2 };
    });
  const fp = [],
    fn = [],
    fs = [],
    fi = [],
    ROWS = 9;
  for (let k = 0; k < 3; k++)
    for (let i = 0, a = 0; i < lip.length; i++) {
      const p = lip[i];
      if (i) a += Math.hypot(p.x - lip[i - 1].x, p.z - lip[i - 1].z);
      const T1 = Math.sqrt((2 * Math.max(0.5, p.top - p.low + 0.6)) / 9.8),
        v0 = (1.5 + 1.15 * k) * (0.8 + 0.5 * Math.sin(a * 0.31 + k) ** 2 + 0.25 * rnd(i + k * 91));
      for (let r = 0; r < ROWS; r++) {
        const t = (r / (ROWS - 1)) * T1,
          d = v0 * t - 0.3;
        fp.push(p.x + p.ox * d, p.top + 0.12 + 0.06 * k - 4.9 * t * t, p.z + p.oz * d);
        const l = Math.hypot(9.8 * t, v0);
        fn.push((p.ox * 9.8 * t) / l, v0 / l, (p.oz * 9.8 * t) / l);
        fs.push(a + k * 37, t, r / (ROWS - 1), k);
        if (r && i && !p.dry && !lip[i - 1].dry && !p.end) {
          const B = fp.length / 3 - 1,
            A = B - ROWS;
          fi.push(A - 1, A, B - 1, B - 1, A, B);
        }
      }
    }
  const fg = new T.BufferGeometry();
  fg.setAttribute('position', new T.Float32BufferAttribute(fp, 3));
  fg.setAttribute('normal', new T.Float32BufferAttribute(fn, 3));
  fg.setAttribute('st', new T.Float32BufferAttribute(fs, 4));
  fg.setIndex(fi);
  const veil = new T.Mesh(
    fg,
    patch(new T.MeshLambertMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false }), {
      v: 'attribute vec4 st;varying vec4 vQ;',
      vm: 'vQ=st;',
      f: 'varying vec4 vQ;',
      // The pattern belongs to the moment when the water left the edge, so it stretches as it falls
      col: `float b=uT-vQ.y,n1=texture2D(uN,vec2(vQ.x/9.+b*.02,b*.35+vQ.w*.31)).r,n2=texture2D(uN,vec2(vQ.x/2.6,b*.8)).r,n3=texture2D(uN,vec2(vQ.x/.9,b*1.7)).r;
float m=n1*.40+n2*.36+n3*.24,cut=.43+vQ.w*.05+vQ.z*.05+.05*sin(vQ.x*.23+1.3*sin(vQ.x*.11));diffuseColor.rgb=vec3(.74,.80,.82)*(.55+.75*n3*n2+.25*n1);diffuseColor.a=smoothstep(cut,cut+.16,m)*smoothstep(0.,.14,vQ.z)*(1.-.75*smoothstep(.8,1.,vQ.z))*(.92-.14*vQ.w);if(diffuseColor.a<.01)discard;`,
    }),
  );
  veil.receiveShadow = true;
  veil.renderOrder = 4;
  S.add(veil);
  // --- Mist where the water lands: soft round clouds that rise and fade, most of them on the big fall
  const mist = [];
  lip.forEach((p, i) => {
    if (p.dry) return;
    const big = 0.5 + 0.75 * Math.min(1, Math.max(0, (p.x - 3940) / 60));
    for (let j = 0; j < (lite ? 1 : 2) + (big > 0.95 ? 1 : 0); j++) {
      const d = 3 + 8 * rnd(i * 17 + j * 3 + 1);
      mist.push(p.x + p.ox * d, p.low + 0.6 + 1.4 * rnd(j + i * 5), p.z + p.oz * d, big, rnd(i * 7 + j * 11));
    }
  });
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
      vertexShader: `attribute vec3 aP;attribute vec2 aB;uniform float uT;varying vec2 u;varying float a;varying float e;void main(){float t=fract(uT*.11+aB.y);u=position.xy;e=aB.y;a=smoothstep(0.,.2,t)*(1.-t)*aB.x;vec3 p=aP+vec3(1.5*t,t*8.*aB.x,3.*t);
vec4 v=viewMatrix*vec4(p,1.);v.xy+=position.xy*(1.8+6.*t)*(.6+aB.x*.6);gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform sampler2D uN;uniform float uT;varying vec2 u;varying float a;varying float e;void main(){float d=length(u),n=texture2D(uN,u*.14+e*7.+uT*.01).r;float k=smoothstep(1.,.1,d+(n-.5)*.9)*min(a,1.)*.27;if(k<.004)discard;gl_FragColor=vec4(vec3(.86,.92,.96),k);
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
      veil.visible = d < 1500;
      return false;
    },
  };
}
