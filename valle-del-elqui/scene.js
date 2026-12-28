// Scene of the Elqui valley. Metres from a point near the Puclaro dam: x east, y altitude above sea level, z south.
import * as T from 'three';
import { unpack } from '../portada/unpack.js';
import { createModels } from './models.js';
const D = 'data/web/';
// Grids of heights, from the finest to the horizon. NEAR: with an image of their own. IN: which ones cut a hole in each
const UP = { rubin: 'pachon', gemini: 'pachon', cumbre: 'tololo', faro: 'costa', cruz: 'costa', cupulas: 'mamalluca' }, // right around the models, and the one each lies in
  NEAR = [...Object.keys(UP), 'puclaro', 'pachon', 'tololo', 'vicuna', 'pisco', 'mamalluca', 'costa'],
  LV = [...NEAR, 'mid', 'far'],
  IN = {
    pachon: ['rubin', 'gemini'],
    tololo: ['cumbre'],
    costa: ['faro', 'cruz'],
    mamalluca: ['cupulas'],
    mid: ['puclaro', 'pachon', 'tololo', 'vicuna', 'pisco', 'mamalluca', 'costa'],
    far: ['mid'],
  };
// lite: for phones, which have far less graphics memory. Images at half size, half the points of the ground, a smaller shadow map
export async function createScene(canvas, W, H, progress = () => {}, { lite = false, night = false } = {}) {
  const sfx = lite ? '-m' : '',
    files = [
      'terrain' + sfx + '.bin',
      'buildings.bin',
      'trees.bin',
      'rocks.bin',
      ...[...NEAR.map(n => n + sfx), 'mid' + sfx, 'far' + sfx].map(n => n + '.avif'),
      ...(night ? ['stars.bin', 'milky.avif'] : []),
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
  R.toneMappingExposure = 0.86;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFShadowMap;
  R.shadowMap.autoUpdate = false;
  const S = new T.Scene(),
    cam = new T.PerspectiveCamera(30, W / H, 20, 420000);
  const sun = new T.Vector3(),
    aim = (a, e) => {
      a *= Math.PI / 180;
      e *= Math.PI / 180;
      sun.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).normalize();
    };
  aim(62, 38);
  const SH = lite ? 2048 : 8192,
    L = new T.DirectionalLight(new T.Color(1, 0.92, 0.8), 4.4);
  L.castShadow = true;
  L.shadow.mapSize.setScalar(SH);
  const sc = L.shadow.camera;
  sc.near = 100;
  sc.far = 60000;
  // By night there is no moon: only the light of the sky, as a camera sees it with the shutter open for some seconds
  if (night) {
    L.castShadow = false;
    L.intensity = 0;
  }
  S.add(
    L,
    L.target,
    night
      ? new T.HemisphereLight(new T.Color(0.62, 0.74, 1), new T.Color(0.34, 0.3, 0.27), 0.3)
      : new T.HemisphereLight(new T.Color(0.55, 0.7, 1), new T.Color(0.42, 0.36, 0.3), 1.3),
  );
  // The shadow map covers more ground when the camera is far away, and moves in steps
  let half = 0;
  const lit = new T.Vector3(1e9, 0, 0);
  const light = (x, y, z, d, force) => {
    const h = 2 ** (Math.round(Math.log2(Math.min(14000, Math.max(160, d * 0.95))) * 1.5) / 1.5);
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
  const U = { uSun: { value: sun }, uSat: { value: 1.22 }, uT: { value: 0 } };
  const DAY = `vec3 skyc(vec3 r){float h=max(r.y,0.);vec3 c=mix(vec3(.55,.70,.90),vec3(.05,.17,.48),1.-exp(-h*5.));c=mix(c,vec3(.93,.90,.86),.10*exp(-h*13.));
 float s=pow(max(dot(normalize(r.xz+1e-5),normalize(uSun.xz)),0.),3.);c=mix(c,vec3(1.2,1.14,1.02),.30*s*exp(-h*5.));float d=max(dot(r,uSun),0.);return c+vec3(1.5,1.35,1.1)*pow(d,60.)*.5;}
 vec3 grade(vec3 c,float s){float l=dot(c,vec3(.25,.62,.13));return max(mix(vec3(l),c,s),0.);}
 vec3 haze(vec3 c,vec3 p,float s){vec3 v=p-cameraPosition;float ds=length(v);vec3 rd=v/ds;float hh=(p.y+cameraPosition.y)*.5;float f=1.-exp(-ds*(2.2e-6+9e-6*exp(-max(hh,0.)/900.)));f=max(f,smoothstep(110000.,150000.,ds));vec3 hz=mix(vec3(.47,.60,.80),vec3(.96,.90,.80),.06+.40*pow(max(dot(rd,uSun),0.),4.));return grade(mix(c,hz,f),mix(1.,uSat,s));}`;
  // The night: a faint glow of the air, stronger over the horizon
  const DARK = `vec3 skyc(vec3 r){float h=max(r.y,0.);return vec3(.0060,.0085,.0150)+vec3(.0110,.0150,.0140)*exp(-h*5.)+vec3(.007,.006,.002)*exp(-h*20.);}
 vec3 grade(vec3 c,float s){return max(c,0.);}
 vec3 haze(vec3 c,vec3 p,float s){vec3 v=p-cameraPosition;float ds=length(v);float hh=(p.y+cameraPosition.y)*.5;float f=1.-exp(-ds*(3.2e-6+1.1e-5*exp(-max(hh,0.)/900.)));f=max(f,smoothstep(110000.,150000.,ds));return mix(c,vec3(.0150,.0190,.0240),f);}`;
  const SKY = night ? DARK : DAY;
  let pid = 0;
  const patch = (m, { v = '', vm = '', f = '', col = '', nor = '', em = '', sat = '1.' } = {}, extra = {}) => {
    const key = 'p' + ++pid;
    m.customProgramCacheKey = () => key;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, { uN: { value: noise } }, extra);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;' + v).replace(
        '#include <project_vertex>',
        // Far away, the ground falls below the horizon: the curve of the Earth
        `vec4 wp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp=instanceMatrix*wp;\n#endif\nvW=(modelMatrix*wp).xyz;vec3 pc=vW;vec2 cq=vW.xz-cameraPosition.xz;pc.y-=dot(cq,cq)*6.7e-8;vec4 mvPosition=viewMatrix*vec4(pc,1.);gl_Position=projectionMatrix*mvPosition;\n` +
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
    maps = Promise.all(LV.map(n => tex(n + sfx, true)));
  const { head: G, r } = await terrain,
    Z = {};
  for (const k of LV) {
    const g = G[k];
    g.w = (g.cols - 1) * g.step;
    g.h = (g.rows - 1) * g.step;
    Z[k] = r.grid(g.rows, g.cols, g.unit);
    if (g.base) for (let i = 0; i < Z[k].length; i++) Z[k][i] += g.base;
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
  const im = Object.fromEntries((await maps).map((t, i) => [LV[i], t]));
  // --- Ground. Detail below the 2 or 10 m of the images is made in the shader: grooves and stones on the dry slopes, rows in the vineyards
  const box = k => new T.Vector4(G[k].x0, G[k].z0, G[k].w, G[k].h);
  const GF = `uniform sampler2D uMid,uFar;uniform vec4 uMb,uFb;varying vec3 vTN;float nz(vec2 p){return texture2D(uN,p).r;}
#ifdef NEAR
uniform sampler2D uNear;uniform vec4 uNb;
#endif
#ifdef DEEP
uniform sampler2D uCos;uniform vec4 uCb;
#endif
float edge(vec2 u,vec4 b,float a,float c){vec2 e=min(u,1.-u)*b.zw;return smoothstep(a,c,min(e.x,e.y));}
float wa=0.,rk=0.,veg=0.;
vec4 wt(float u,float v,float o,float m){return mix(texture2D(uN,vec2(vW.x/u,vW.y/v+o)),texture2D(uN,vec2(vW.z/u+.37,vW.y/v+o)),m);}
`;
  const GC = `vec3 tn=normalize(vTN);float dc=length(vW-cameraPosition),sl=1.-tn.y;
vec2 fu=(vW.xz-uFb.xy)/uFb.zw,mu=(vW.xz-uMb.xy)/uMb.zw;vec4 gt=texture2D(uFar,fu);
#ifndef FAR
gt=mix(gt,texture2D(uMid,mu),edge(mu,uMb,60.,5000.));
#endif
#ifdef DEEP
{vec2 nu=(vW.xz-uCb.xy)/uCb.zw;gt=mix(gt,texture2D(uCos,nu),edge(nu,uCb,20.,900.));}
#endif
#ifdef NEAR
{vec2 nu=(vW.xz-uNb.xy)/uNb.zw;gt=mix(gt,texture2D(uNear,nu),edge(nu,uNb,10.,BLEND));}
#endif
vec3 gc=gt.rgb;wa=smoothstep(.35,.65,(1.-gt.a)*2.);
float land=1.-wa,nf=1.-smoothstep(1200.,9000.,dc),nr=1.-smoothstep(300.,2500.,dc);
veg=smoothstep(.004,.03,gc.g-max(gc.r,gc.b));
float n1=nz(vW.xz/67.)-.5,n2=nz(vW.zx/17.3+.3)-.5;
// Two turned copies of the noise, so that no weave shows
vec2 ra=mat2(.829,.559,-.559,.829)*vW.xz,rb=mat2(.292,-.956,.956,.292)*vW.xz;
float n3=nz(ra/31.)-.5,n4=nz(rb/12.7)-.5,gr=texture2D(uN,ra/43.).a-.5;
gc*=1.+land*((n1*.10+n2*.18)*nf+(n3*.24+n4*.24+gr*.16*(1.-smoothstep(60.,420.,dc)))*nr)*mix(1.,.7,veg);
// Steep dry slopes: grooves run down, layers lie flat
vec2 wd=normalize(tn.xz+1e-4);float wm=smoothstep(.35,.65,wd.x*wd.x);
vec4 t1=wt(61.,520.,.6,wm),t2=wt(19.,170.,.17,wm);
rk=smoothstep(.08,.30,sl+n1*.08)*nf*land*(1.-veg);
#ifdef DEEP
rk*=.35;
#endif
gc*=1.+rk*((t1.r-.5)*.42+(t2.r-.5)*.36);
// Right next to it: gravel
float n5=nz(ra/4.9+n4)-.5,n6=nz(rb/2.1)-.5,ck=1.-smoothstep(150.,700.,dc);gc*=1.+land*ck*(1.-.6*veg)*(n5*.42+n6*.34);
// Fields: leaves let light through. The image, taken from above between the rows, is darker than what the eye sees from the side
float gl=dot(gc,vec3(.3,.6,.1));gc=mix(gc,mix(vec3(gl),gc,.86)*vec3(1.22,1.10,1.)+vec3(.006,.008,.002),veg*(1.-smoothstep(.12,.3,sl)));
// Rows of the vineyards, 3 m apart
gc*=1.-.30*veg*(1.-smoothstep(.10,.2,sl))*(1.-smoothstep(250.,1100.,dc))*smoothstep(.1,.45,abs(fract(dot(vW.xz,vec2(.316,.105)))-.5));
diffuseColor.rgb=gc*1.12;`;
  const GN = `{float k1=1.-smoothstep(2500.,12000.,dc),k2=1.-smoothstep(300.,2000.,dc);vec2 a=((texture2D(uN,vW.xz/67.).gb-.5)*.26*k1+(texture2D(uN,vW.xz/19.).gb-.5)*.34*k2)*land;
vec3 n=normalize(tn-vec3(a.x,0.,a.y)*(1.-rk*.5));vec2 w1=t1.gb-.5,w2=t2.gb-.5;
vec3 tg=mix(vec3(1.,0.,0.),vec3(0.,0.,1.),wm);n=normalize(n-rk*tg*(w1.x*.8+w2.x*.5*k2));
n=normalize(n+vec3(texture2D(uN,ra/4.9+n4).g-.5,0.,texture2D(uN,rb/6.3).b-.5)*.55*ck*land*(1.-veg));
n=normalize(mix(n,vec3(0.,1.,0.),wa));normal=normalize((viewMatrix*vec4(n,0.)).xyz);}`;
  // Water: the sky on small waves over the colour of the image
  const GE = `
if(wa>.01){vec3 V=normalize(cameraPosition-vW);float kw=1.-smoothstep(1500.,30000.,dc);vec2 q=(texture2D(uN,vW.xz/310.+uT*.0035).gb+texture2D(uN,vW.zx/173.-uT*.005).gb-1.)*.08*(.25+.75*kw)+(texture2D(uN,vW.xz/41.+uT*.012).gb+texture2D(uN,vW.zx/23.-uT*.016).gb-1.)*.10*(1.-smoothstep(300.,4000.,dc));
vec3 N=normalize(vec3(-q.x,1.,-q.y));float F=.02+.98*pow(1.-max(dot(N,V),.04),5.);vec3 r=reflect(-V,N);r.y=abs(r.y)+.02;
vec3 w=diffuseColor.rgb*1.15*(.85+.3*nz(vW.xz/2900.+uT*.0002));outgoingLight=mix(outgoingLight,mix(w,skyc(normalize(r))*.8,clamp(F,0.,.65)),wa);}
`;
  const ex = {
      uMid: { value: im.mid },
      uFar: { value: im.far },
      uMb: { value: box('mid') },
      uFb: { value: box('far') },
    },
    mat = k => {
      const m = new T.MeshLambertMaterial(),
        near = NEAR.includes(k);
      m.defines = near
        ? { NEAR: 1, BLEND: k == 'costa' ? '900.' : k in UP ? '60.' : '500.' }
        : { [k.toUpperCase()]: 1 };
      if (k in UP) m.defines.DEEP = 1;
      return patch(
        m,
        { v: 'varying vec3 vTN;', vm: 'vTN=normal;', f: GF, col: GC, nor: GN, em: GE },
        near
          ? {
              ...ex,
              uNear: { value: im[k] },
              uNb: { value: box(k) },
              uCos: { value: im[UP[k]] ?? null },
              uCb: { value: UP[k] ? box(UP[k]) : null },
            }
          : ex,
      );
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
      drop = s * 3;
    const put = (i, c, r, d) => {
      const x = g.x0 + Math.min(g.cols - 1, c0 + c) * s,
        z = g.z0 + Math.min(g.rows - 1, r0 + r) * s;
      P[i * 3] = x;
      P[i * 3 + 1] = h(c0 + c, r0 + r) - d - (skip && skip(x, z) ? s * 4 : 0);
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
  // --- Houses and towers. a: 0 metal roof, 40 flat roof of a tower, 90 plain wall, 150 house, 200 stone, 220 tower
  const facade = patch(new T.MeshLambertMaterial(), {
    v: 'attribute vec2 fuv;attribute vec4 bc;varying vec2 vF;varying vec4 vB;varying vec3 vN2;',
    vm: 'vF=fuv*.02-vec2(0.,100.);vB=bc;vN2=normal;',
    f: `varying vec2 vF;varying vec4 vB;varying vec3 vN2;float win;float h1(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
float bx(vec2 f,vec2 lo,vec2 hi,vec2 w){vec2 a=smoothstep(lo-w,lo+w,f)*(1.-smoothstep(hi-w,hi+w,f));return a.x*a.y;}`,
    col: `win=0.;float K=vB.a*255.,dc=length(vW-cameraPosition);vec3 cc=pow(vB.rgb,vec3(2.2));float id=h1(floor(vB.rg*255.+.5)+vB.b*99.),i2=fract(id*17.3),i3=fract(id*91.7);
float n1=texture2D(uN,vW.xz/29.).r,fl=1.-smoothstep(.2,.6,fwidth(vF.x));
if(K<20.){
 // Corrugated sheets, some with rust
 float s=vF.x/.82,sh=h1(vec2(floor(s),id*50.));cc*=1.+(sh-.5)*.24*fl;cc*=1.-.30*fl*smoothstep(.44,.5,abs(fract(s)-.5));
 float ru=smoothstep(.50,.72,texture2D(uN,vW.xz/17.+id).r*.7+sh*.3*fl+.15*(1.-fl))*step(.35,i2);cc=mix(cc,vec3(.19,.080,.042)*(.7+.6*n1),ru*.55);cc*=.86+.28*n1;
}else if(K<60.){cc*=.80+.4*n1;}
else{
 vec2 q,fw;float v=vF.y;
 if(K<190.){
  // Houses: metal sheets, boards or plaster
  float panel=h1(vec2(floor(vF.x/.85),floor(v/2.2)+id*9.));cc*=1.+(i3<.62?(panel-.5)*.17*fl:0.);
  if(i3>.62&&i3<.82){float b=fwidth(v)/.16;cc*=1.-.22*smoothstep(.36,.5,abs(fract(v/.16)-.5))*(1.-smoothstep(.2,.6,b));}
  float st=texture2D(uN,vec2(vF.x/7.+id,v/60.)).r;cc*=.80+.34*st;cc=mix(cc,vec3(.20,.10,.055),smoothstep(.60,.80,st)*.35*step(.5,i2)*step(i3,.62));
  if(K>120.){
   q=vec2(vF.x/mix(1.9,3.0,i2),v/2.75);fw=fwidth(q);vec2 fr=fract(q),c=floor(q);float r=h1(c+id*31.),fade=1.-smoothstep(.35,.9,max(fw.x,fw.y));
   float has=step(.24,r)*step(0.,v);vec2 a=vec2(.27-.07*i3,.33),b=vec2(.73+.07*i3,.80);if(r>.88&&c.y<.5){a.y=.02;b=vec2(.62,.76);}
   float w=bx(fr,a,b,fw*.7+.004),o=bx(fr,a-vec2(.045,.035),b+vec2(.045,.035),fw*.7+.004);
   vec3 rim=i2>.45?vec3(.62,.60,.55):cc*.5;float mu=smoothstep(.02+fw.x,.0,abs(fr.x-.5));
   vec3 gl=mix(vec3(.030,.035,.042),vec3(.17,.155,.13),step(.72,fract(r*7.))*.8);
   vec3 near=mix(mix(cc,rim,o*has*.85),mix(gl,rim,mu*.7),w*has);cc=mix(mix(cc,vec3(.05),.20*step(0.,v)),near,fade);win=w*has*fade;
  }
  // Under the main floor: stone and concrete, or stilts
  float un=smoothstep(.03,-.03,v);vec3 st2=vec3(.215,.190,.160)*(.65+.7*texture2D(uN,vF/6.).r);
  if(i2>.66){float po=smoothstep(.09,.05,abs(fract(vF.x/2.3)-.5));st2=mix(vec3(.028,.024,.020),vec3(.13,.095,.065),max(po,smoothstep(-.35,-.2,v))*fl+.25*(1.-fl));}
  cc=mix(cc,st2,un);win*=1.-un;cc*=mix(.62,1.,smoothstep(-1.,3.5,v));
 }else if(K<210.){
  // Stone and plaster: tall windows with a frame, and a cornice on every floor
  q=vec2(vF.x/2.9,v/3.6);fw=fwidth(q);vec2 fr=fract(q);float r=h1(floor(q)+id*31.),fade=1.-smoothstep(.35,.9,max(fw.x,fw.y));
  float w=bx(fr,vec2(.29,.20),vec2(.71,.78),fw*.7+.004),o=bx(fr,vec2(.22,.15),vec2(.78,.86),fw*.7+.004),co=smoothstep(.10,.05,abs(fr.y-.97));
  vec3 c2=cc*mix(1.,1.16,max(co,o));c2=mix(c2,mix(vec3(.035,.040,.048),vec3(.15,.14,.12),step(.75,r)*.7),w);
  cc=mix(cc*.80,c2,fade);win=w*fade;cc*=mix(.72,1.,smoothstep(-1.,5.,v))*(.92+.16*n1);
 }else{
  // Towers: bands of balconies, a grid of windows, or both by turns
  float bay=mix(2.9,3.8,i2);q=vec2(vF.x/bay,v/2.75);fw=fwidth(q);vec2 fr=fract(q),c=floor(q);float r=h1(c+id*31.),fy=1.-smoothstep(.35,.9,fw.y),fx=1.-smoothstep(.35,.9,fw.x);
  vec3 dk=mix(vec3(.040,.050,.062),vec3(.17,.16,.145),step(.70,r)*.7*fx);float band=bx(vec2(.5,fr.y),vec2(-9.,.40),vec2(9.,.93),fw*.7+.004),dv=smoothstep(.09,.05,abs(fract(q.x*.5)-.5)*2.)*fx;
  vec3 A=mix(cc*(1.+.10*step(fr.y,.40)),mix(dk,cc*.55,dv),band);float wa=band*(1.-dv);A=mix(mix(cc,vec3(.06),.42),A,fy);
  float w=bx(fr,vec2(.20,.32),vec2(.80,.84),fw*.7+.004);vec3 B=mix(mix(cc,vec3(.06),.28),mix(cc*(1.-.10*smoothstep(.06,.02,fr.y)),dk,w),min(fx,fy));
  float alt=step(.5,fract(c.x*.5+.25)),m=id<.42?1.:id<.72?0.:alt;cc=mix(B,A,m);win=mix(w,wa,m)*min(fx,fy);
  float g=smoothstep(3.1,2.9,v);cc=mix(cc,vec3(.05,.052,.055),g*.75);cc*=mix(.70,1.,smoothstep(0.,14.,v))*(.93+.14*n1);
 }
}
diffuseColor.rgb=cc;`,
    em: `if(win>.01){vec3 V=normalize(cameraPosition-vW),n=normalize(vN2),r=reflect(-V,n);r.y=max(r.y,.03);float F=.07+.6*pow(1.-max(dot(V,n),0.),4.);outgoingLight+=win*F*min(skyc(normalize(r)),vec3(1.4))*.7;}`,
  });
  const buildings = async () => {
    const { head, r } = await unpack(await get('buildings.bin')),
      BT = head.tiles,
      nb = BT.reduce((a, t) => a + t[0], 0),
      np = BT.reduce((a, t) => a + t[1], 0),
      B = { n: r.raw(nb, 1), z: r.diff(nb, 2), d: r.raw(nb, 2), h: r.raw(nb, 2) };
    for (const k of ['k', 'wr', 'wg', 'wb', 'tr', 'tg', 'tb', 's']) B[k] = Uint8Array.from(r.raw(nb, 1));
    const X = r.diff(np, 2),
      Y = r.diff(np, 2);
    let b0 = 0,
      p0 = 0;
    const jobs = BT.map(([n, p, ox, oz, low]) => {
      const b = {};
      for (const k in B) b[k] = B[k].slice(b0, b0 + n);
      const j = { id: [ox, oz, low], b, x: X.slice(p0, p0 + p), z: Y.slice(p0, p0 + p), cut: lite ? 45 : 0 };
      b0 += n;
      p0 += p;
      return j;
    }).sort((a, b) => b.x.length - a.x.length);
    const crew = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
    await Promise.all(
      Array.from({ length: crew }, async () => {
        const w = new Worker(new URL('./build.worker.js', import.meta.url), { type: 'module' });
        for (let j; (j = jobs.shift()); ) {
          const d = await new Promise((done, fail) => {
            w.onmessage = e => done(e.data);
            w.onerror = e => fail(Error('building worker: ' + e.message));
            w.postMessage(j, [j.x.buffer, j.z.buffer]);
          });
          if (!d.I.length) continue;
          const g = new T.BufferGeometry(),
            at = (n, A, k, z) => g.setAttribute(n, new T.BufferAttribute(A, k, z).onUpload(free));
          at('position', d.P, 4);
          at('normal', d.N, 4, true);
          at('fuv', d.F, 2);
          at('bc', d.C, 4, true);
          g.setIndex(new T.BufferAttribute(d.I, 1).onUpload(free));
          const c = new T.Vector3((d.lo[0] + d.hi[0]) / 2, (d.lo[1] + d.hi[1]) / 2, (d.lo[2] + d.hi[2]) / 2);
          g.boundingSphere = new T.Sphere(c, Math.hypot(...d.hi.map((v, i) => v - d.lo[i])) / 2);
          const o = new T.Mesh(g, facade);
          o.castShadow = o.receiveShadow = true;
          o.scale.setScalar(0.05);
          o.position.set(d.id[0], d.id[2], d.id[1]);
          S.add(o);
        }
        w.terminate();
      }),
    );
  };
  // --- Trees: only the squares near the camera are drawn. From valparaiso/
  const groves = [];
  const trees = async () => {
    const { head, r } = await unpack(await get('trees.bin')),
      n = head.tiles.reduce((a, t) => a + t[0], 0),
      tx = r.diff(n, 2),
      tz = r.diff(n, 2),
      ts = r.raw(n, 1),
      step = lite ? 3 : 1;
    const ball = det => {
      const g = new T.IcosahedronGeometry(1, det),
        p = g.attributes.position,
        q = g.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)],
          k = !det ? 0.95 : 0.78 + 0.36 * Math.abs(Math.sin(x * 7.1 + y * 3.3) * Math.cos(z * 6.3 - y * 4.7));
        p.setXYZ(i, x * k, y * k, z * k);
        q.setXYZ(i, x, y * 0.8 + 0.25, z);
      }
      return g;
    };
    const fine = ball(1),
      rough = ball(0);
    const m = patch(new T.MeshLambertMaterial(), {
        col: 'diffuseColor.rgb*=.62+.75*texture2D(uN,vW.xz/7.+vW.y/9.).r;',
        nor: 'vec3 lq=floor(vW*1.3);vec3 ln=fract(sin(vec3(dot(lq,vec3(12.9,78.2,37.7)),dot(lq,vec3(39.3,11.1,83.1)),dot(lq,vec3(73.1,52.2,9.1))))*43758.5)-.5;normal=normalize(normal+ln*.8*(1.-smoothstep(300.,1200.,length(vW-cameraPosition))));',
      }),
      M = new T.Matrix4(),
      C = new T.Color(),
      v = new T.Vector3();
    let e = 0;
    for (const [k, ox, oz] of head.tiles) {
      const o = new T.InstancedMesh(rough, m, Math.ceil(k / step)),
        b = new T.Box3();
      for (let i = e, j = 0; i < e + k; i += step, j++) {
        const x = ox + tx[i] / 4,
          z = oz + tz[i] / 4,
          s = ((ts[i] / 20) * (lite ? 1.35 : 1)) / 2,
          a = Math.sin(i * 91.7) * 0.5 + 0.5,
          // Some are poplars, tall and thin
          tall = i % 17 === 0 ? 2.1 : 1;
        M.makeRotationY(i);
        M.scale(
          v.set(
            (s * (0.9 + a * 0.3)) / tall ** 0.6,
            s * tall * (0.85 + 0.3 * Math.sin(i * 17.9)),
            (s * 1.05) / tall ** 0.6,
          ),
        );
        v.set(x, height(x, z) + s * 0.62 * tall, z);
        b.expandByPoint(v);
        M.setPosition(v);
        o.setMatrixAt(j, M);
        o.setColorAt(j, C.setRGB(0.052 + 0.05 * a, 0.078 + 0.045 * a, 0.026 + 0.016 * a));
      }
      e += k;
      o.boundingSphere = b.getBoundingSphere(new T.Sphere());
      o.boundingSphere.radius += 8;
      o.castShadow = o.receiveShadow = true;
      S.add(o);
      o.balls = [rough, fine];
      groves.push(o);
    }
  };
  // --- Loose rocks on the slopes under the telescopes
  const scree = [];
  const rocks = async () => {
    const { head, r } = await unpack(await get('rocks.bin')),
      g = new T.IcosahedronGeometry(1, 1),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)],
        k = 0.72 + 0.5 * Math.abs(Math.sin(x * 5.3 + y * 2.1 + 1) * Math.cos(z * 4.7 - y * 3.9));
      p.setXYZ(i, x * k, y * k, z * k);
    }
    g.computeVertexNormals();
    const m = patch(new T.MeshLambertMaterial(), {
        col: 'diffuseColor.rgb*=.66+.68*texture2D(uN,vW.xz/5.+vW.y/4.).r;',
        nor: 'normal=normalize(normal+(viewMatrix*vec4((texture2D(uN,vW.xz/3.1+vW.y/2.3).gbr-.5)*1.4,0.)).xyz);',
      }),
      M = new T.Matrix4(),
      Q = new T.Quaternion(),
      E = new T.Euler(),
      C = new T.Color(),
      v = new T.Vector3(),
      w = new T.Vector3();
    const rough = (det => {
      const q = new T.IcosahedronGeometry(1, det),
        a = q.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const k = 0.75 + 0.45 * Math.abs(Math.sin(a.getX(i) * 9.1 + a.getY(i) * 5.7 + a.getZ(i) * 3.3));
        a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k);
      }
      q.computeVertexNormals();
      return q;
    })(0);
    for (const [n, x0, z0] of Object.values(head.sites)) {
      const X = Float32Array.from(r.raw(n, 2)),
        Z1 = Float32Array.from(r.raw(n, 2)),
        R1 = Float32Array.from(r.raw(n, 2)),
        big = R1.reduce((a, v) => a + (v > 54), 0),
        two = [new T.InstancedMesh(rough, m, n - big), new T.InstancedMesh(g, m, big)],
        put = [0, 0];
      for (let i = 0; i < n; i++) {
        const l1 = +(R1[i] > 54),
          o = two[l1],
          at = put[l1]++,
          x = x0 + X[i] / 50,
          z = z0 + Z1[i] / 50,
          s = R1[i] / 60,
          a = Math.sin(i * 91.7) * 0.5 + 0.5;
        v.set(x, height(x, z) + s * 0.12, z);
        M.compose(v, Q.setFromEuler(E.set(a * 0.6, i, a * 0.5)), w.set(s * (0.8 + a * 0.6), s * (0.5 + a * 0.4), s));
        o.setMatrixAt(at, M);
        const l = 0.8 + 0.5 * Math.abs(Math.sin(i * 7.3));
        o.setColorAt(at, C.setRGB(0.185 * l, (0.15 + 0.012 * a) * l, (0.115 + 0.02 * a) * l));
      }
      for (const o of two) {
        o.computeBoundingSphere();
        o.castShadow = o.receiveShadow = true;
        S.add(o);
        scree.push(o);
      }
    }
  };
  createModels(S, patch, height, night);
  const heaven = night && (await Promise.all([get('stars.bin').then(unpack), tex('milky', false)]));
  await Promise.all([buildings(), trees(), rocks()]);
  // --- The sky of the night. Milky Way: in 0 to 1, square root of the light, right ascension to the left from the middle
  let stars = null;
  const heavens = () => {
    const [{ head, r }, milky] = heaven;
    milky.wrapS = T.RepeatWrapping;
    milky.minFilter = T.LinearFilter;
    milky.generateMipmaps = false;
    const X = [0, 1, 2].map(() => r.raw(head.n, 2)),
      m = r.raw(head.n, 1),
      C = [0, 1, 2].map(() => r.raw(head.n, 1)),
      P = new Float32Array(head.n * 3),
      Q = new Float32Array(head.n * 4);
    for (let i = 0; i < head.n; i++) {
      for (let k = 0; k < 3; k++) {
        P[i * 3 + k] = X[k][i] / 32767 - 1;
        Q[i * 4 + k] = (C[k][i] / 255) ** 1.35;
      }
      Q[i * 4 + 3] = m[i] / 25 - 2;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(P, 3));
    g.setAttribute('q', new T.BufferAttribute(Q, 4));
    stars = new T.Points(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { uPx: { value: 1 } },
        // Brighter stars are drawn a little wider, as on film. Near the horizon the air dims and reddens them
        vertexShader: `attribute vec4 q;uniform float uPx;varying vec3 c;varying float w;void main(){float l=pow(10.,-.4*(q.w-2.6)),e=max(position.y,.012);
vec3 air=exp(-vec3(.09,.13,.21)*(1./(e+.025)));w=(1.35+2.3*pow(l,.32))*uPx;c=q.rgb*l*air*22./(w*w)*uPx*uPx;gl_Position=projectionMatrix*modelViewMatrix*vec4(position*190000.,1.);gl_PointSize=max(w*1.8,2.);}`,
        fragmentShader: `varying vec3 c;varying float w;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*4.5);if(d>1.)discard;gl_FragColor=vec4(c*a,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
      }),
    );
    stars.frustumCulled = false;
    S.add(stars);
    return new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        ...U,
        uN: { value: noise },
        uMw: { value: milky },
        uEq: { value: new T.Matrix3().fromArray(head.eq).transpose() },
      },
      vertexShader:
        'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec3 d;uniform mat3 uEq;uniform vec3 uSun;uniform float uSat,uT;uniform sampler2D uN,uMw;' +
        SKY +
        `void main(){vec3 r=normalize(d),c=skyc(r),q=uEq*r;vec2 uv=vec2(.5-atan(q.y,q.x)/6.2831853,.5+asin(clamp(q.z,-1.,1.))/3.14159265);
vec3 m=textureLod(uMw,vec2(uv.x,1.-uv.y),0.).rgb;m*=m;m=mix(vec3(dot(m,vec3(.3,.55,.15))),m,.85);float e=max(r.y,.012);
c+=m*.85*exp(-vec3(.09,.13,.21)/(e+.025))*smoothstep(-.01,.03,r.y);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/140.;}`,
    });
  };
  // --- Sky with a few thin clouds near the horizon
  const sky = new T.Mesh(
    new T.SphereGeometry(200000, 64, 48),
    night
      ? heavens()
      : new T.ShaderMaterial({
          side: T.BackSide,
          depthWrite: false,
          uniforms: { ...U, uN: { value: noise } },
          vertexShader:
            'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader:
            'varying vec3 d;uniform vec3 uSun;uniform float uSat,uT;uniform sampler2D uN;' +
            SKY +
            `void main(){vec3 r=normalize(d),c=skyc(r);if(r.y>0.){vec2 p=r.xz/(r.y+.06);float a=texture2D(uN,p*.045+uT*.00006).r*.62+texture2D(uN,p*.17+.4).r*.38;float k=smoothstep(.54,.76,a)*smoothstep(0.,.07,r.y);c=mix(c,vec3(1.05,1.02,1.)*(1.15-.35*a),k*.55);}
 vec3 hz=mix(vec3(.47,.60,.80),vec3(.96,.90,.80),.06+.40*pow(max(dot(r,uSun),0.),4.));c=mix(hz,c,smoothstep(-.012,.045,r.y));gl_FragColor=vec4(grade(c,mix(1.,uSat,.5)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;}`,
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
    cam.near = Math.min(300, Math.max(1.5, Math.min(alt, Math.hypot(t[0] - p[0], t[1] - p[1], t[2] - p[2])) * 0.12));
    cam.updateProjectionMatrix();
    cam.lookAt(...t);
    cam.updateMatrixWorld();
    sky.position.copy(cam.position);
    if (stars) {
      stars.position.copy(cam.position);
      stars.material.uniforms.uPx.value = Math.max(1, R.domElement.height / 1000);
    }
    const d = Math.hypot(t[0] - p[0], t[1] - p[1], t[2] - p[2]);
    if (!night) light(t[0], t[1], t[2], d);
    // Points about two pixels apart on the screen are enough
    const px = (2 * Math.tan((fov * Math.PI) / 360)) / R.domElement.height;
    for (const o of tiles) {
      const e = (o.s * (lite ? 0.6 : 1)) / (Math.max(1, o.c.distanceTo(cam.position) - o.r) * px);
      o.m.geometry = o.G4[e > 2.2 ? 0 : e > 1.1 ? 1 : e > 0.55 ? 2 : 3];
    }
    const near = (o, m) => o.boundingSphere.center.distanceTo(cam.position) - o.boundingSphere.radius < m * (30 / fov);
    for (const o of groves) {
      o.visible = near(o, lite ? 2500 : 6000);
      o.geometry = o.balls[+near(o, lite ? 150 : 400)];
    }
    for (const o of scree) o.visible = near(o, 1800);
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
    patch,
    U,
    noise,
    T,
    time: t => (U.uT.value = t),
  };
}
