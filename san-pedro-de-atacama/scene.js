// San Pedro de Atacama scene. Metres from a point between the Valle de la Luna and the town: x east, y altitude above sea level, z south.
import * as T from 'three';
import { town, distance, smoothTown, streets, ayllus } from './pueblo.js';
import { sunShadow } from '../portada/sombra.js';
import { unpack } from '../portada/unpackraw.js';
import { startMap } from '../portada/mapas.js';
const D = 'data/web/';
// Grids of heights, from the finest to the horizon: the Anfiteatro and the Duna Mayor (spot), the salt range and the town (near), from there to the Láscar (mid), and two places far away. IN: which ones cut a hole in each
const LV = ['spot', 'near', 'mid', 'tatio', 'miscanti', 'far'],
  IN = { near: ['spot'], mid: ['near'], far: ['mid', 'tatio', 'miscanti'] };
// Finer images that load when the camera comes near: box (x, z) in metres. See PLACES and AWAY in grid.py. slot 0 is for the wide ones
const FINE = [
  ['w-tatio', 14000, -76000, 36000, -52000, 0],
  ['w-miscanti', 38000, 80000, 60000, 104000, 0],
  ['p-lagunas', -3000, 13000, 8000, 27000, 1],
  ['p-chaxa', 5000, 41000, 13000, 49000, 1],
  ['p-toconao', 23000, 27600, 28400, 33000, 1],
  ['p-licancabur', 35000, -12999, 41999, -6000, 1],
  ['p-lascar', 49500, 46000, 57000, 53500, 1],
  ['p-alma', 48500, 8500, 54500, 14500, 1],
  ['p-tatio', 22000, -67500, 29500, -60000, 1],
  ['p-miscanti', 44000, 86000, 54000, 98000, 1],
];
// lite: for phones, which have far less graphics memory. Images at half size, half the points of the salt range, a smaller shadow map
export async function createScene(canvas, W, H, progress = () => {}, { lite = false } = {}) {
  const sfx = lite ? '-m' : '',
    files = ['terrain' + sfx + '.bin', ...['spot' + sfx, 'near' + sfx, 'mid' + sfx, 'far'].map(n => n + '.avif')],
    get = await startMap(D, files, v => progress(v / 0.6));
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
  R.toneMappingExposure = 0.86;
  const S = new T.Scene(),
    cam = new T.PerspectiveCamera(30, W / H, 20, 260000);
  const sun = new T.Vector3(),
    aim = (a, e) => {
      a *= Math.PI / 180;
      e *= Math.PI / 180;
      sun.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).normalize();
    };
  aim(292, 34);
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
    const h =
      2 ** (Math.round(Math.log2(Math.min(14000, Math.max(distance(x, z) < 1950 ? 150 : 900, d * 0.95))) * 1.5) / 1.5);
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
  const U = { uSun: { value: sun }, uSat: { value: 1.32 }, uT: { value: 0 } };
  const SKY = `vec3 skyc(vec3 r){float h=max(r.y,0.);vec3 c=mix(vec3(.55,.70,.90),vec3(.05,.17,.48),1.-exp(-h*5.));c=mix(c,vec3(.95,.82,.68),.10*exp(-h*13.));
 float s=pow(max(dot(normalize(r.xz+1e-5),normalize(uSun.xz)),0.),3.);c=mix(c,vec3(1.25,1.08,.86),.30*s*exp(-h*5.));float d=max(dot(r,uSun),0.);return c+vec3(1.6,1.25,.85)*pow(d,60.)*.5;}
 vec3 grade(vec3 c,float s){float l=dot(c,vec3(.25,.62,.13));return max(mix(vec3(l),c,s),0.);}
 vec3 haze(vec3 c,vec3 p,float s){vec3 v=p-cameraPosition;float ds=length(v);vec3 rd=v/ds;float hh=(p.y+cameraPosition.y)*.5;float f=1.-exp(-ds*(4.5e-6+1.05e-5*exp(-max(hh,0.)/1300.)));f=max(f,smoothstep(70000.,118000.,ds));vec3 hz=mix(vec3(.45,.60,.82),vec3(.95,.82,.66),.06+.40*pow(max(dot(rd,uSun),0.),4.));return grade(mix(c,hz,f),mix(1.,uSat,s));}`;
  let pid = 0;
  const patch = (
    m,
    { v = '', pos = '', vm = '', f = '', col = '', nor = '', em = '', sat = '1.' } = {},
    extra = {},
  ) => {
    const key = 'p' + ++pid;
    m.customProgramCacheKey = () => key;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, { uN: { value: noise } }, extra);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec3 vG;' + v)
        .replace(
          '#include <project_vertex>',
          // Far away, the ground falls below the horizon: the curve of the Earth
          `vec4 wq=vec4(transformed,1.);vec3 gn=normal;\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\n${pos}\nvW=(modelMatrix*wq).xyz;vG=gn;vec3 pc=vW;vec2 cq=vW.xz-cameraPosition.xz;pc.y-=dot(cq,cq)*6.7e-8;vec4 mvPosition=viewMatrix*vec4(pc,1.);gl_Position=projectionMatrix*mvPosition;\n` +
            vm,
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vW;varying vec3 vG;uniform vec3 uSun;uniform float uSat,uT;uniform sampler2D uN;' +
            SKY +
            f,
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
  const tex = async (n, srgb, blob = get(n + '.avif')) => {
    const im = await createImageBitmap(await blob, {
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
    maps = Promise.all([tex('spot' + sfx, true), tex('near' + sfx, true), tex('mid' + sfx, true), tex('far', true)]);
  const { head: G, r } = await terrain,
    Z = {};
  for (const k of LV) {
    const g = G[k];
    g.w = (g.cols - 1) * g.step;
    g.h = (g.rows - 1) * g.step;
    Z[k] = r.grid(g.rows, g.cols, g.unit);
    if (g.base) for (let i = 0; i < Z[k].length; i++) Z[k][i] += g.base;
  }
  smoothTown(G.near, Z.near);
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
  const [spot, near, mid, far] = await maps;
  // --- Ground. Detail below the resolution of the satellite image is made in the shader: layers and grooves on the walls, grain of the sand
  const box = k => new T.Vector4(G[k].x0, G[k].z0, G[k].w, G[k].h);
  const GF = `uniform sampler2D uMid,uFar;uniform vec4 uMb,uFb;
#ifdef FINE
uniform sampler2D uT0,uT1,uT2;uniform vec4 uB0,uB1,uB2;uniform vec3 uFin;
#endif
varying vec3 vTN;float nz(vec2 p){return texture2D(uN,p).r;}
#ifdef NEAR
uniform sampler2D uNear,uStreets,uLanes;uniform vec4 uNb,uTown,uAyllus;
#endif
#ifdef SPOT
uniform sampler2D uSpot;uniform vec4 uPb;
#endif
float edge(vec2 u,vec4 b,float a,float c){vec2 e=min(u,1.-u)*b.zw;return smoothstep(a,c,min(e.x,e.y));}
float rk,wa=0.;
vec4 wt(float u,float v,float o,float m){return mix(texture2D(uN,vec2(vW.x/u,vW.y/v+o)),texture2D(uN,vec2(vW.z/u+.37,vW.y/v+o)),m);}
`;
  const GC = `vec3 tn=normalize(vTN);float dc=length(vW-cameraPosition),sl=1.-tn.y;
vec2 fu=(vW.xz-uFb.xy)/uFb.zw,mu=(vW.xz-uMb.xy)/uMb.zw;vec3 gc=texture2D(uFar,fu).rgb;
#ifndef FAR
{vec4 t=texture2D(uMid,mu);float k=edge(mu,uMb,60.,1800.);gc=mix(gc,t.rgb,k);wa=k*(1.-t.a)*2.;}
#endif
#ifdef FINE
{vec2 u=(vW.xz-uB0.xy)/uB0.zw;float k=edge(u,uB0,60.,2500.)*uFin.x;if(k>0.){vec4 t=texture2D(uT0,u);gc=mix(gc,t.rgb,k);wa=mix(wa,(1.-t.a)*2.,k);}}
{vec2 u=(vW.xz-uB1.xy)/uB1.zw;float k=edge(u,uB1,20.,700.)*uFin.y;if(k>0.){vec4 t=texture2D(uT1,u);gc=mix(gc,t.rgb,k);wa=mix(wa,(1.-t.a)*2.,k);}}
{vec2 u=(vW.xz-uB2.xy)/uB2.zw;float k=edge(u,uB2,20.,700.)*uFin.z;if(k>0.){vec4 t=texture2D(uT2,u);gc=mix(gc,t.rgb,k);wa=mix(wa,(1.-t.a)*2.,k);}}
wa=smoothstep(.3,.8,wa);
#endif
#ifdef NEAR
{vec2 nu=(vW.xz-uNb.xy)/uNb.zw;gc=mix(gc,texture2D(uNear,nu).rgb,edge(nu,uNb,20.,500.));}
#endif
#ifdef SPOT
{vec2 pu=(vW.xz-uPb.xy)/uPb.zw;gc=mix(gc,texture2D(uSpot,pu).rgb,edge(pu,uPb,2.,40.));}
#endif
float n1=nz(vW.xz/67.)-.5,n2=nz(vW.zx/17.3+.3)-.5,nf=1.-smoothstep(1500.,9000.,dc),nr=1.-smoothstep(500.,3500.,dc);
gc*=1.+(n1*.06+n2*.14)*nf;gc*=1.+((nz(vW.xz/43.+.7)-.5)*(nz(vW.zx/211.)-.2)*.45+(nz(vW.xz/9.7)-.5)*.24+(texture2D(uN,vW.xz/90.).a-.5)*.10)*nr;
// Steep sides: u runs along the wall and v up it. Grooves stand upright, layers lie flat
vec2 wd=normalize(tn.xz+1e-4);float wm=smoothstep(.35,.65,wd.x*wd.x);
vec4 t1=wt(47.,420.,.6,wm),t2=wt(15.,130.,.17,wm),t3=wt(260.,17.,.4,wm);
rk=smoothstep(.12,.34,sl+n1*.06)*nf;
gc*=1.+rk*((t1.r-.5)*.55+(t2.r-.5)*.45+(t3.r-.5)*.35);
// The satellite looks down and mixes the red walls with the salt at their foot
#ifdef NEAR
gc=mix(gc,gc*vec3(.98,.76,.60),rk*.7);
vec2 townUV=(vW.xz-uTown.xy)/uTown.zw;
vec2 farmUV=(vW.xz-uAyllus.xy)/uAyllus.zw;
float urban=edge(townUV,uTown,5.,90.),rural=edge(farmUV,uAyllus,5.,120.);
float closeUp=1.-smoothstep(950.,3500.,dc);
float road=mix(texture2D(uLanes,farmUV).r*rural,texture2D(uStreets,townUV).r,urban);
float dust=1.+n1*.27+n2*.23+(nz(vW.xz/3.2)-.5)*.16;
// Retain green fields, but soften bright roof traces in the satellite image under the houses.
float soil=smoothstep(.005,.068,gc.r-gc.g);
float farm=max(.42*soil,.78*smoothstep(.22,.44,gc.b));
gc=mix(gc,vec3(.272,.187,.126)*dust,mix(farm*rural,.74*soil,urban)*closeUp);
gc=mix(gc,vec3(.41,.296,.205)*dust,road*closeUp);
#endif
diffuseColor.rgb=gc;`;
  const GN = `{float k1=1.-smoothstep(2500.,12000.,dc),k2=1.-smoothstep(300.,2000.,dc);vec2 a=(texture2D(uN,vW.xz/67.).gb-.5)*.22*k1+(texture2D(uN,vW.xz/11.).gb-.5)*.30*k2;
vec3 n=normalize(tn-vec3(a.x,0.,a.y)*(1.-rk*.6));vec2 w1=t1.gb-.5,w2=t2.gb-.5,w3=t3.gb-.5;
vec3 tg=mix(vec3(1.,0.,0.),vec3(0.,0.,1.),wm);n=normalize(n-rk*(tg*(w1.x*.9+w2.x*.6*k2)+vec3(0.,1.,0.)*w3.y*.35));
normal=normalize((viewMatrix*vec4(n,0.)).xyz);}`;
  // Lagoons: the sky on small waves over the colour of the bottom
  const GE = `
#ifdef FINE
if(wa>.01){vec3 V=normalize(cameraPosition-vW);vec2 q=(texture2D(uN,vW.xz/41.+uT*.006).gb+texture2D(uN,vW.zx/23.-uT*.008).gb-1.)*.10*(1.-smoothstep(1500.,14000.,dc)*.8);vec3 N=normalize(vec3(-q.x,1.,-q.y));float F=.03+.97*pow(1.-max(dot(N,V),.02),5.);vec3 r=reflect(-V,N);r.y=abs(r.y);
outgoingLight=mix(outgoingLight,mix(outgoingLight*vec3(.72,.89,.96),skyc(normalize(r)),clamp(F+.05,0.,.85)),wa);}
#endif
`;
  const blank = new T.DataTexture(new Uint8Array(4), 1, 1);
  blank.needsUpdate = true;
  const ex = {
      uMid: { value: mid },
      uFar: { value: far },
      uMb: { value: box('mid') },
      uFb: { value: box('far') },
      uT0: { value: blank },
      uT1: { value: blank },
      uT2: { value: blank },
      uB0: { value: new T.Vector4(1e9, 1e9, 1, 1) },
      uB1: { value: new T.Vector4(1e9, 1e9, 1, 1) },
      uB2: { value: new T.Vector4(1e9, 1e9, 1, 1) },
      uFin: { value: new T.Vector3() },
      uNear: { value: near },
      uStreets: { value: blank },
      uLanes: { value: blank },
      uAyllus: { value: new T.Vector4(...ayllus) },
      uTown: { value: new T.Vector4(...streets) },
      uNb: { value: box('near') },
      uSpot: { value: spot },
      uPb: { value: box('spot') },
    },
    mat = k => {
      const m = new T.MeshLambertMaterial();
      m.defines = { [k.toUpperCase()]: 1 };
      if (k == 'spot') m.defines.NEAR = 1;
      if (k != 'spot' && k != 'near' && k != 'far') m.defines.FINE = 1;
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
  LV.forEach(k => {
    const g = G[k],
      a = Z[k],
      m = mat(k),
      h = (c, r) => a[Math.min(g.rows - 1, Math.max(0, r)) * g.cols + Math.min(g.cols - 1, Math.max(0, c))],
      up = IN[k],
      skip = up && ((x, z) => up.some(u => inside(u, x, z, g.step * 0.6)));
    for (let r = 0; r + 1 < g.rows; r += N)
      for (let c = 0; c + 1 < g.cols; c += N) {
        const x = g.x0 + c * g.step,
          z = g.z0 + r * g.step,
          s = N * g.step;
        if (up?.some(u => inside(u, x, z, g.step) && inside(u, x + s, z + s, g.step))) continue;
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
  const village = town({ T, S, cam, R, lite, patch, height, free, ex });
  // --- The finer images: the wide one of the area in slot 0, and the two nearest places in the others. They fade in
  const slots = [0, 1, 2].map(() => ({ id: null, in: 0 }));
  let loading = 0,
    turn = 0;
  const near2 = (f, x, z) => Math.hypot(Math.max(f[1] - x, 0, x - f[3]), Math.max(f[2] - z, 0, z - f[4]));
  const load = async (f, i) => {
    const o = slots[i],
      id = (o.id = f[0]);
    loading++;
    try {
      const q = await fetch(D + id + sfx + '.avif');
      if (!q.ok) throw Error(id + ': ' + q.status);
      const t = await tex(id, true, q.blob());
      if (o.id !== id) return t.dispose();
      ex['uT' + i].value = t;
      ex['uB' + i].value.set(f[1], f[2], f[3] - f[1], f[4] - f[2]);
      o.in = performance.now();
    } catch (e) {
      console.warn(e.message);
      if (o.id === id) setTimeout(() => o.id === id && !o.in && (o.id = null), 5000);
    } finally {
      loading--;
    }
  };
  // x, z: where the camera looks at or is about to, d: how far it is from there. Returns true while an image fades in
  const visit = (x, z, d) => {
    if (d < 30000)
      for (const wide of [true, false]) {
        const L = FINE.filter(f => (f[5] === 0) === wide)
          .map(f => [near2(f, x, z), f])
          .filter(f => f[0] < (wide ? 15000 : 6000))
          .sort((a, b) => a[0] - b[0])
          .slice(0, wide ? 1 : 2);
        for (const [, f] of L) {
          if (slots.some(o => o.id === f[0])) continue;
          const i = wide
            ? 0
            : ([1, 2].find(i => !slots[i].id) ??
              [1, 2].find(i => !L.some(l => l[1][0] === slots[i].id)) ??
              1 + (turn++ % 2));
          const o = slots[i];
          o.id = null;
          o.in = 0;
          ex.uFin.value.setComponent(i, 0);
          ex['uT' + i].value.dispose();
          ex['uT' + i].value = blank;
          load(f, i);
        }
      }
    let on = village.visit(x, z, d);
    slots.forEach((o, i) => {
      const k = o.in ? Math.min(1, (performance.now() - o.in) / 900) : 0;
      if (k !== ex.uFin.value.getComponent(i)) on = true;
      ex.uFin.value.setComponent(i, k);
    });
    return on;
  };
  const setSun = (a, e) => {
    aim(a, e);
    half = 0;
  };
  const shot = (p, t, fov, target) => {
    cam.position.set(...p);
    cam.fov = fov;
    const alt = Math.max(4, p[1] - ground(p[0], p[2]));
    cam.near = Math.min(400, Math.max(1.5, alt * 0.12));
    cam.updateProjectionMatrix();
    cam.lookAt(...t);
    cam.updateMatrixWorld();
    village.update(target);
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
    visit,
    patch,
    U,
    noise,
    // for the pictures: wait until the finer images are in
    get detail() {
      return village.detail;
    },
    get moving() {
      return village.moving || loading > 0 || slots.some((o, i) => o.id && ex.uFin.value.getComponent(i) < 1);
    },
    T,
    time: t => (U.uT.value = t),
  };
}
