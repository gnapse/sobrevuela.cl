// Torres del Paine scene. Metres from the middle of the massif: x east, y altitude above sea level, z south.
import * as T from 'three';
import { sunShadow } from '../portada/sombra.js';
import { unpack } from '../portada/unpack.js';
const D = 'data/web/';
// Three grids of heights, one inside the other: the massif (near), the lakes and the glacier (mid) and the horizon (far)
const LV = ['near', 'mid', 'far'];
// lite: for phones, which have far less graphics memory. Images at half size, half the points of the massif, a smaller shadow map
export async function createScene(canvas, W, H, progress = () => {}, { lite = false } = {}) {
  const sfx = lite ? '-m' : '',
    files = [
      'terrain' + sfx + '.bin',
      ...['near' + sfx, 'mid' + sfx, 'far', 'nearm', 'midm', 'geo'].map(n => n + '.avif'),
    ],
    sizes = await (await fetch(D + 'index.json')).json(),
    total = files.reduce((a, n) => a + sizes[n], 0),
    got = {};
  const get = async n => {
    const q = await fetch(D + n);
    if (!q.ok) throw Error(`${n}: ${q.status}`);
    const P = [];
    for (const rd = q.body.getReader(); ; ) {
      const { done, value } = await rd.read();
      if (done) break;
      P.push(value);
      got[n] = Math.min((got[n] || 0) + value.length, sizes[n]);
      progress(Object.values(got).reduce((a, b) => a + b) / total);
    }
    return new Blob(P);
  };
  const free = function () {
    this.array = null;
  };
  const R = new T.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: !lite,
    powerPreference: 'high-performance',
  });
  R.setPixelRatio(1);
  R.setSize(W, H, false);
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.05;
  const S = new T.Scene(),
    cam = new T.PerspectiveCamera(30, W / H, 20, 260000);
  const sun = new T.Vector3(),
    aim = (a, e) => {
      a *= Math.PI / 180;
      e *= Math.PI / 180;
      sun.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).normalize();
    };
  aim(62, 33);
  const SH = lite ? 2048 : 8192,
    L = new T.DirectionalLight(new T.Color(1, 0.9, 0.76), 4.7);
  const sc = L.shadow.camera;
  sc.near = 100;
  sc.far = 60000;
  sunShadow(R, L, SH);
  S.add(L, L.target, new T.HemisphereLight(new T.Color(0.5, 0.68, 1), new T.Color(0.32, 0.31, 0.29), 1.25));
  // The shadow map covers more ground when the camera is far away, and moves in steps
  let half = 0;
  const lit = new T.Vector3(1e9, 0, 0);
  const light = (x, y, z, d, force) => {
    const h = 2 ** (Math.round(Math.log2(Math.min(14000, Math.max(900, d * 0.95))) * 1.5) / 1.5);
    if (!force && h === half && Math.hypot(x - lit.x, z - lit.z) < half * 0.2) return;
    half = h;
    sc.left = sc.bottom = -h;
    sc.right = sc.top = h;
    sc.updateProjectionMatrix();
    const tx = (2 * h) / SH;
    L.shadow.normalBias = tx * 1.8;
    L.shadow.bias = (-tx * 3.2) / 60000 - 0.000004;
    lit.set(x, y, z);
    L.target.position.copy(lit);
    L.position.copy(lit).addScaledVector(sun, 28000);
    R.shadowMap.needsUpdate = true;
  };
  const U = { uSun: { value: sun }, uSat: { value: 1.18 }, uT: { value: 0 } };
  const SKY = `vec3 skyc(vec3 r){float h=max(r.y,0.);vec3 c=mix(vec3(.55,.70,.90),vec3(.05,.17,.48),1.-exp(-h*5.));c=mix(c,vec3(.95,.82,.68),.10*exp(-h*13.));
 float s=pow(max(dot(normalize(r.xz+1e-5),normalize(uSun.xz)),0.),3.);c=mix(c,vec3(1.25,1.08,.86),.30*s*exp(-h*5.));float d=max(dot(r,uSun),0.);return c+vec3(1.6,1.25,.85)*pow(d,60.)*.5;}
 vec3 grade(vec3 c,float s){float l=dot(c,vec3(.25,.62,.13));return max(mix(vec3(l),c,s),0.);}
 vec3 haze(vec3 c,vec3 p,float s){vec3 v=p-cameraPosition;float ds=length(v);vec3 rd=v/ds;float hh=(p.y+cameraPosition.y)*.5;float f=1.-exp(-ds*(4.5e-6+1.05e-5*exp(-max(hh,0.)/1300.)));f=max(f,smoothstep(70000.,118000.,ds));vec3 hz=mix(vec3(.45,.60,.82),vec3(.95,.82,.66),.06+.40*pow(max(dot(rd,uSun),0.),4.));return grade(mix(c,hz,f),mix(1.,uSat,s));}`;
  let pid = 0;
  const patch = (m, { v = '', vm = '', f = '', col = '', nor = '', em = '', sat = '1.' } = {}, extra = {}) => {
    const key = 'p' + ++pid;
    m.customProgramCacheKey = () => key;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, { uN: { value: noise } }, extra);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;' + v).replace(
        '#include <project_vertex>',
        // Far away, the ground falls below the horizon: the curve of the Earth
        `vW=(modelMatrix*vec4(transformed,1.)).xyz;vec3 pc=vW;vec2 cq=vW.xz-cameraPosition.xz;pc.y-=dot(cq,cq)*6.7e-8;vec4 mvPosition=viewMatrix*vec4(pc,1.);gl_Position=projectionMatrix*mvPosition;\n` +
          vm,
      );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vW;uniform vec3 uSun;uniform float uSat,uT;uniform sampler2D uN;' + SKY + f,
        )
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + col)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + nor)
        .replace(
          '#include <opaque_fragment>',
          em + `\n#include <opaque_fragment>\ngl_FragColor.rgb=haze(gl_FragColor.rgb,vW,${sat});`,
        );
    };
    return m;
  };
  const aniso = Math.min(lite ? 4 : 16, R.capabilities.getMaxAnisotropy());
  const tex = async (n, srgb) => {
    const im = await createImageBitmap(await get(n + '.avif'), {
        imageOrientation: 'none',
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      }),
      t = new T.Texture(im);
    t.flipY = false;
    t.generateMipmaps = true;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
    t.anisotropy = aniso;
    t.needsUpdate = true;
    t.onUpdate = () => {
      im.close();
      t.onUpdate = null;
    };
    return t;
  };
  // Repeating noise. r: height, gb: slope, a: fine grain
  const noise = (() => {
    const n = 512,
      h = new Float32Array(n * n),
      rnd = (x, y, s) => {
        let v = Math.imul((x * 374761393 + y * 668265263 + s * 982451653) | 0, 1274126177);
        v ^= v >>> 15;
        v = Math.imul(v, 1103515245);
        return ((v ^ (v >>> 13)) >>> 0) / 4294967296;
      };
    for (let o = 0, p = 8, a = 0.5; o < 6; o++, p *= 2, a *= 0.52)
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const u = (x * p) / n,
            v = (y * p) / n,
            i = Math.floor(u),
            j = Math.floor(v);
          let fx = u - i,
            fy = v - j;
          fx = fx * fx * (3 - 2 * fx);
          fy = fy * fy * (3 - 2 * fy);
          const g = (a, b) => rnd((i + a) % p, (j + b) % p, o);
          h[y * n + x] +=
            a * ((g(0, 0) * (1 - fx) + g(1, 0) * fx) * (1 - fy) + (g(0, 1) * (1 - fx) + g(1, 1) * fx) * fy);
        }
    let lo = 9,
      hi = -9;
    for (const v of h) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    const d = new Uint8Array(n * n * 4),
      q = (x, y) => (h[(y & 511) * n + (x & 511)] - lo) / (hi - lo);
    for (let y = 0, i = 0; y < n; y++)
      for (let x = 0; x < n; x++, i += 4) {
        d[i] = q(x, y) * 255;
        d[i + 1] = 128 + Math.max(-127, Math.min(127, (q(x + 1, y) - q(x - 1, y)) * 900));
        d[i + 2] = 128 + Math.max(-127, Math.min(127, (q(x, y + 1) - q(x, y - 1)) * 900));
        d[i + 3] = rnd(x, y, 99) * 255;
      }
    const t = new T.DataTexture(d, n, n);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.magFilter = T.LinearFilter;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = aniso;
    t.needsUpdate = true;
    return t;
  })();
  const terrain = get('terrain' + sfx + '.bin').then(unpack),
    maps = Promise.all([
      tex('near' + sfx, true),
      tex('mid' + sfx, true),
      tex('far', true),
      tex('nearm'),
      tex('midm'),
      tex('geo'),
    ]);
  const { head: G, r } = await terrain,
    Z = {};
  for (const k of LV) {
    const g = G[k];
    g.w = (g.cols - 1) * g.step;
    g.h = (g.rows - 1) * g.step;
    Z[k] = r.grid(g.rows, g.cols, g.unit);
  }
  const lin = (a, w, h, c, r) => {
    const j = Math.min(w - 2, Math.max(0, Math.floor(c))),
      i = Math.min(h - 2, Math.max(0, Math.floor(r))),
      u = c - j,
      v = r - i,
      q = i * w + j;
    return (a[q] * (1 - u) + a[q + 1] * u) * (1 - v) + (a[q + w] * (1 - u) + a[q + w + 1] * u) * v;
  };
  const inside = (k, x, z, m = 0) => {
    const g = G[k];
    return x > g.x0 + m && x < g.x0 + g.w - m && z > g.z0 + m && z < g.z0 + g.h - m;
  };
  const height = (x, z) => {
      for (const k of LV)
        if (inside(k, x, z)) {
          const g = G[k];
          return lin(Z[k], g.cols, g.rows, (x - g.x0) / g.step, (z - g.z0) / g.step);
        }
      return 0;
    },
    ground = height;
  const [near, mid, far, nearm, midm, geo] = await maps;
  // --- Ground. Detail below the resolution of the satellite image is made in the shader: rock on the walls, crevasses, grass
  const box = k => new T.Vector4(G[k].x0, G[k].z0, G[k].w, G[k].h);
  const GF = `uniform sampler2D uMid,uFar,uMidM;uniform vec4 uMb,uFb;varying vec3 vTN;float nz(vec2 p){return texture2D(uN,p).r;}
#ifdef NEAR
uniform sampler2D uNear,uNearM,uGeo;uniform vec4 uNb;
#endif
float edge(vec2 u,vec4 b,float a,float c){vec2 e=min(u,1.-u)*b.zw;return smoothstep(a,c,min(e.x,e.y));}
float wat,ice,rk;
vec4 wt(float u,float v,float o,float m){return mix(texture2D(uN,vec2(vW.x/u,vW.y/v+o)),texture2D(uN,vec2(vW.z/u+.37,vW.y/v+o)),m);}
`;
  const GC = `vec3 tn=normalize(vTN);float dc=length(vW-cameraPosition),sl=1.-tn.y;
vec2 fu=(vW.xz-uFb.xy)/uFb.zw,mu=(vW.xz-uMb.xy)/uMb.zw;vec3 gc=texture2D(uFar,fu).rgb;vec3 mk=vec3(0.);
#ifndef FAR
{float e=edge(mu,uMb,60.,1800.);gc=mix(gc,texture2D(uMid,mu).rgb,e);mk=texture2D(uMidM,mu).rgb;}
#endif
vec3 ct=vec3(9.,-9.,1.);float nm=0.;
#ifdef NEAR
{vec2 nu=(vW.xz-uNb.xy)/uNb.zw;nm=edge(nu,uNb,20.,400.);gc=mix(gc,texture2D(uNear,nu).rgb,nm);mk=mix(mk,texture2D(uNearM,nu).rgb,nm);ct=texture2D(uGeo,nu).rgb*vec3(3200.,3200.,1.);}
#endif
wat=smoothstep(.44,.56,mk.r);ice=mk.g;float gla=smoothstep(.3,.7,mk.b)*(1.-wat)*(1.-smoothstep(.20,.38,1.-normalize(vTN).y)*smoothstep(300.,500.,vW.y));
float n1=nz(vW.xz/67.)-.5,n2=nz(vW.zx/17.3+.3)-.5,n3=nz(vW.xz/410.)-.5,nf=1.-smoothstep(1500.,9000.,dc),nr=1.-smoothstep(120.,900.,dc);
float lum=dot(gc,vec3(.3,.6,.1));
gc*=1.+n3*.22+(n1*.55+n2*.4)*nf*(1.-.75*smoothstep(.35,.7,lum));
// Bare rock on the steep sides: u runs along the wall and v up it, so the cracks stand upright
// Two flat projections, along x and along z, mixed by the direction of the wall
vec2 wd=normalize(tn.xz+1e-4);float wm=smoothstep(.35,.65,wd.x*wd.x),wv=vW.y;
float jt=nz(vW.xz/1300.+vW.y/2100.)*2.4;vec4 t1=wt(83.,760.,.6+jt,wm),t2=wt(29.,310.,jt*1.7,wm),t3=wt(300.,31.,.4,wm),t4=wt(420.,420.,.1,wm);
float a1=wt(210.,1500.,.2,wm).r,a2=t1.r,a3=t2.r,b1=wt(900.,95.,0.,wm).r,b2=t3.r,bl=t4.r;
rk=smoothstep(.30,.50,sl+n1*.10)*(1.-wat)*(1.-gla);
float wob=(nz(vW.xz/900.)-.5)*110.+(bl-.5)*70.+(a2-.5)*9.,up=smoothstep(-12.,12.,vW.y-ct.x+wob),dn=smoothstep(14.,-14.,vW.y-ct.y+wob*1.6),dk=max(up,dn);
#ifdef NEAR
vec3 gr=mix(vec3(.345,.312,.28),vec3(.255,.235,.22),smoothstep(.35,.75,a1))*(.80+.42*bl);gr=mix(gr,vec3(.42,.32,.225),smoothstep(.52,.78,wt(520.,700.,.8,wm).r)*.55);
gr*=.66+.5*a2;gr*=1.-.5*(1.-smoothstep(.0,.09,abs(a2-.47)))*(1.-smoothstep(4000.,16000.,dc));gr*=1.-.30*(1.-smoothstep(.0,.10,abs(a3-.5)))*nf;
// The wall above the lake Torres has dark streaks of water
{vec2 wq=(vW.xz-vec2(2420.,-4000.))/vec2(260.,460.);float wl=1.-smoothstep(.7,1.1,dot(wq,wq));gr*=1.-wl*(.25+.55*smoothstep(.38,.60,wt(700.,5200.,.45,wm).r));}
vec3 sd=mix(vec3(.060,.054,.054),vec3(.125,.108,.098),b1)*(.70+.6*b2)*(.8+.4*a2);
sd*=1.+.9*dn;vec3 rc=mix(gr,sd,dk);
// Where the sun reaches the wall in the satellite image and it is not too steep, its own colour, with the cracks of the rock
float lgt=smoothstep(.12,.24,lum),rel=ct.z*(1.-smoothstep(.40,.64,sl));vec3 rs=min(gc,vec3(.62))*(.70+.6*mix(b2,a2,lgt))*(.84+.32*mix(b1,a1,lgt))*(1.-.35*smoothstep(.60,.80,a3)*nf);rc=mix(rc,rs,rel);
#else
vec3 rc=mix(gc,vec3(.16,.145,.135)*(.7+.6*b1)*(.8+.4*a2),.55);
#endif
float sn=smoothstep(.34,.55,lum)*smoothstep(.12,.03,abs(gc.r-gc.b));
float led=smoothstep(.60,.84,wt(520.,170.,0.,wm).r*.6+a1*.4)*smoothstep(.35,.6,bl)*sn;
float rm=smoothstep(430.,250.,length(vW.xz-vec2(-6270.,1530.)))*smoothstep(2380.,2560.,vW.y);rm*=.35+.65*smoothstep(.30,.55,a2+.25*bl);gc=mix(gc,vec3(.74,.79,.87),rm);sn=max(sn,rm);rk*=1.-.85*rm;
gc=mix(gc,rc,rk*(1.-.55*sn*(1.-smoothstep(.45,.62,sl))));gc=mix(gc,vec3(.80,.84,.90),led*rk*.6);
// The ice of the glaciers: crevasses across the flow, wider and darker near, and blue walls at the front
float crk=0.;if(gla>.01){vec2 ip=mat2(.88,-.47,.47,.88)*vW.xz+(nz(vW.xz/900.)-.5)*220.;float zn=smoothstep(.36,.60,nz(vW.zx/2300.+.2))*.7+.3,s0=1.-smoothstep(5000.,16000.,dc),s1=1.-smoothstep(1500.,5500.,dc);
float w1=textureLod(uN,vW.xz/4200.,4.).r*7.+textureLod(uN,vW.zx/1500.+.6,4.).r*1.7,k1=abs(fract(ip.y/75.+w1)-.5)*2.,k2=abs(fract(ip.y/24.+w1*2.6+textureLod(uN,ip/700.,3.).r*3.)-.5)*2.,g1=textureLod(uN,ip/vec2(1500.,520.),2.).r,g2=textureLod(uN,ip/vec2(620.,170.)+.4,2.).r;
crk=max(smoothstep(.55,.95,k1)*smoothstep(.44,.56,g1)*s0,smoothstep(.45,.95,k2)*smoothstep(.42,.56,g2)*.85*s1)*zn*gla;
float fr=smoothstep(.10,.30,sl)*gla;gc=mix(gc,gc*vec3(.93,1.,1.06),gla);gc=mix(gc,vec3(.15,.25,.34),crk*.8);gc=mix(gc,mix(vec3(.30,.52,.66),vec3(.66,.78,.86),smoothstep(.3,.7,wt(120.,900.,.1,wm).r)),fr*.8);}
diffuseColor.rgb=gc;`;
  const GN = `{float k1=(1.-smoothstep(3000.,14000.,dc)),k2=1.-smoothstep(400.,2500.,dc);vec2 a=(texture2D(uN,vW.xz/67.).gb-.5)*.34*k1+(texture2D(uN,vW.xz/11.).gb-.5)*.40*k2+(texture2D(uN,vW.xz/410.).gb-.5)*.30;a*=1.-wat;
vec3 n=normalize(tn-vec3(a.x,0.,a.y)*(1.-rk));vec2 w1=t1.gb-.5,w2=t2.gb-.5,w3=t3.gb-.5;
vec3 tg=mix(vec3(1.,0.,0.),vec3(0.,0.,1.),wm);float amp=rk*k1*(.35+.65*smoothstep(.45,.75,sl));n=normalize(n-amp*(tg*(w1.x*.9+w2.x*.7*k1)+vec3(0.,1.,0.)*(w3.y*.55*(.3+.7*dk)+w2.y*.2)));
normal=normalize((viewMatrix*vec4(n,0.)).xyz);}`;
  const GE = `if(wat>0.){vec3 V=cameraPosition-vW;float ds=length(V);V/=ds;vec2 p=vW.xz;float t=uT,f0=1.-smoothstep(200.,1500.,ds),f1=1.-smoothstep(1500.,12000.,ds);
vec2 q=(texture2D(uN,p/9.+vec2(t*.05,t*.03)).gb-.502)*.30*f0+(texture2D(uN,p/47.+vec2(t*.018,-t*.012)).gb-.502)*.24*f1+(texture2D(uN,p/330.+vec2(t*.0035,t*.002)).gb-.502)*.12;
vec3 N=normalize(vec3(-q.x,1.,-q.y));float nv=max(dot(N,V),.02),F=.02+.98*pow(1.-nv,5.);F=min(F,mix(.6,.34,smoothstep(300.,3000.,ds)));vec3 r=reflect(-V,N);r.y=abs(r.y)+.10*smoothstep(300.,3000.,ds);r=normalize(r);vec3 h=normalize(V+uSun);float sh=mix(700.,120.,smoothstep(300.,9000.,ds)),gl=pow(max(dot(N,h),0.),sh)*sh*.004;
vec3 wc=gc*1.25*(1.-.45*pow(1.-nv,3.))*(1.+.10*(nz(p/vec2(1900.,700.))-.5))+skyc(r)*F*.75+vec3(1.,.88,.7)*min(gl,2.5)*(.15+F*2.);outgoingLight=mix(outgoingLight,wc,wat);}`;
  const ex = {
      uMid: { value: mid },
      uFar: { value: far },
      uMidM: { value: midm },
      uMb: { value: box('mid') },
      uFb: { value: box('far') },
      uNear: { value: near },
      uNearM: { value: nearm },
      uGeo: { value: geo },
      uNb: { value: box('near') },
    },
    mat = k => {
      const m = new T.MeshLambertMaterial();
      m.defines = { [k.toUpperCase()]: 1 };
      return patch(m, { v: 'varying vec3 vTN;', vm: 'vTN=normal;', f: GF, col: GC, nor: GN, em: GE }, ex);
    };
  // One tile: (n+1)² points plus a skirt that hides the cracks between levels of detail
  const N = 64,
    index = s => {
      const I = [],
        w = N + 1,
        e = w * w;
      for (let r = 0; r < N; r += s)
        for (let c = 0; c < N; c += s) {
          const a = r * w + c,
            b = a + s,
            d = a + s * w,
            f = d + s;
          I.push(a, d, b, b, d, f);
        }
      const E = [
        [c => [c, e + c], 0],
        [c => [N * w + c, e + w + c], 1],
        [r => [r * w, e + 2 * w + r], 1],
        [r => [r * w + N, e + 3 * w + r], 0],
      ];
      for (const [f, flip] of E)
        for (let i = 0; i < N; i += s) {
          const [a, b] = f(i),
            [c, d] = f(i + s);
          flip ? I.push(a, b, c, c, b, d) : I.push(a, c, b, c, d, b);
        }
      return new T.BufferAttribute(new Uint16Array(I), 1);
    },
    BI = [1, 2, 4, 8].map(index),
    tiles = [];
  const tile = (g, h, c0, r0, skip) => {
    const w = N + 1,
      e = w * w,
      n = e + 4 * w,
      P = new Float32Array(n * 3),
      Q = new Int16Array(n * 4),
      s = g.step,
      drop = s * 5;
    const put = (i, c, r, d) => {
      const x = g.x0 + Math.min(g.cols - 1, c0 + c) * s,
        z = g.z0 + Math.min(g.rows - 1, r0 + r) * s;
      P[i * 3] = x;
      P[i * 3 + 1] = h(c0 + c, r0 + r) - d - (skip && skip(x, z) ? 150 : 0);
      P[i * 3 + 2] = z;
      const a = (h(c0 + c - 1, r0 + r) - h(c0 + c + 1, r0 + r)) / (2 * s),
        b = (h(c0 + c, r0 + r - 1) - h(c0 + c, r0 + r + 1)) / (2 * s),
        l = 32767 / Math.hypot(a, b, 1);
      Q[i * 4] = a * l;
      Q[i * 4 + 1] = l;
      Q[i * 4 + 2] = b * l;
    };
    for (let r = 0; r < w; r++) for (let c = 0; c < w; c++) put(r * w + c, c, r, 0);
    for (let i = 0; i < w; i++) {
      put(e + i, i, 0, drop);
      put(e + w + i, i, N, drop);
      put(e + 2 * w + i, 0, i, drop);
      put(e + 3 * w + i, N, i, drop);
    }
    const q = new T.BufferGeometry();
    q.setAttribute('position', new T.BufferAttribute(P, 3));
    q.setAttribute('normal', new T.BufferAttribute(Q, 4, true));
    q.computeBoundingSphere();
    return q;
  };
  LV.forEach((k, l) => {
    const g = G[k],
      a = Z[k],
      m = mat(k),
      h = (c, r) => a[Math.min(g.rows - 1, Math.max(0, r)) * g.cols + Math.min(g.cols - 1, Math.max(0, c))],
      up = LV[l - 1],
      skip = up && ((x, z) => inside(up, x, z, g.step * 0.6));
    for (let r = 0; r + 1 < g.rows; r += N)
      for (let c = 0; c + 1 < g.cols; c += N) {
        const x = g.x0 + c * g.step,
          z = g.z0 + r * g.step,
          s = N * g.step;
        if (up && inside(up, x, z, g.step) && inside(up, x + s, z + s, g.step)) continue;
        const q = tile(g, h, c, r, skip);
        for (const j in q.attributes) q.attributes[j].onUpload(free);
        const G4 = BI.map(ix => {
            const b = new T.BufferGeometry();
            b.setAttribute('position', q.attributes.position);
            b.setAttribute('normal', q.attributes.normal);
            b.setIndex(ix);
            b.boundingSphere = q.boundingSphere;
            return b;
          }),
          o = new T.Mesh(G4[0], m);
        o.castShadow = o.receiveShadow = k != 'far';
        S.add(o);
        tiles.push({ m: o, G4, s: g.step, c: q.boundingSphere.center, r: q.boundingSphere.radius });
      }
  });
  // --- Sky with a few thin clouds near the horizon
  const sky = new T.Mesh(
    new T.SphereGeometry(200000, 64, 48),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { ...U, uN: { value: noise } },
      vertexShader:
        'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec3 d;uniform vec3 uSun;uniform float uSat,uT;uniform sampler2D uN;' +
        SKY +
        `void main(){vec3 r=normalize(d),c=skyc(r);if(r.y>0.){vec2 p=r.xz/(r.y+.06);float a=texture2D(uN,p*.045+uT*.00006).r*.62+texture2D(uN,p*.17+.4).r*.38;float k=smoothstep(.54,.76,a)*smoothstep(0.,.07,r.y);c=mix(c,vec3(1.05,1.02,1.)*(1.15-.35*a),k*.55);}
 vec3 hz=mix(vec3(.45,.60,.82),vec3(.95,.82,.66),.06+.40*pow(max(dot(r,uSun),0.),4.));c=mix(hz,c,smoothstep(-.012,.045,r.y));gl_FragColor=vec4(grade(c,mix(1.,uSat,.5)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;}`,
    }),
  );
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  S.add(sky);
  const setSun = (a, e) => {
    aim(a, e);
    half = 0;
  };
  const shot = (p, t, fov) => {
    cam.position.set(...p);
    cam.fov = fov;
    const alt = Math.max(4, p[1] - ground(p[0], p[2]));
    cam.near = Math.min(400, Math.max(1.5, alt * 0.12));
    cam.updateProjectionMatrix();
    cam.lookAt(...t);
    cam.updateMatrixWorld();
    sky.position.copy(cam.position);
    const d = Math.hypot(t[0] - p[0], t[1] - p[1], t[2] - p[2]);
    light(t[0], t[1], t[2], d);
    // Points about two pixels apart on the screen are enough
    const px = (2 * Math.tan((fov * Math.PI) / 360)) / R.domElement.height;
    for (const o of tiles) {
      const e = (o.s * (lite ? 0.6 : 1)) / (Math.max(1, o.c.distanceTo(cam.position) - o.r) * px);
      o.m.geometry = o.G4[e > 2.2 ? 0 : e > 1.1 ? 1 : e > 0.55 ? 2 : 3];
    }
    R.render(S, cam);
  };
  const resize = (w, h) => {
    R.setSize(w, h, false);
    cam.aspect = w / h;
  };
  const seen = (x, y, z) => {
    const p = cam.position,
      d = Math.hypot(x - p.x, z - p.z),
      e = Math.max(0.9, 1 - 300 / d);
    for (let i = 1; i <= 160; i++) {
      const t = e * (i / 160) ** 1.4;
      if (height(p.x + (x - p.x) * t, p.z + (z - p.z) * t) > p.y + (y - p.y) * t) return false;
    }
    return true;
  };
  return {
    R,
    S,
    height,
    seen,
    cam,
    shot,
    resize,
    ground,
    setSun,
    T,
    hasBorder: !!sizes['frontera.json'],
    time: t => (U.uT.value = t),
  };
}
