// Scene of Antofagasta. Metres from the plaza Colón: x east, y altitude above the sea, z south.
import * as T from 'three';
import { unpack } from '../portada/unpack.js';
import { createWoods } from '../portada/bosque.js';
import { createRock } from './roca.js';
import { createRuins } from './ruinas.js';
import { createCentre } from './centro.js';
import { createBirds } from './aves.js';
import { createPalms } from './palmas.js';
const D = 'data/web/';
// Grids of heights, from the finest to the horizon. IN: which ones cut a hole in each
const LV = ['city', 'mid', 'far'],
  IN = { mid: ['city'], far: ['mid'] };
// lite: for phones, which have far less graphics memory. Images at half size, half the points of the ground, a smaller shadow map
export async function createScene(canvas, W, H, progress = () => {}, { lite = false } = {}) {
  const sfx = lite ? '-m' : '',
    IMG = Object.fromEntries(['city', 'mid', 'far', 'city-r'].map(n => [n, n + sfx])),
    files = [
      'terrain' + sfx + '.bin',
      'arco' + sfx + '.bin',
      'muro' + sfx + '.bin',
      'trees.bin',
      'palms.bin',
      'buildings.bin',
      ...Object.values(IMG).map(n => n + '.avif'),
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
  R.toneMappingExposure = 1;
  R.shadowMap.enabled = true;
  R.shadowMap.type = T.PCFShadowMap;
  R.shadowMap.autoUpdate = false;
  const S = new T.Scene(),
    cam = new T.PerspectiveCamera(30, W / H, 20, 420000);
  // Afternoon in winter: the sun comes from the north-west, over the sea. It lights the hills behind the city and the side of La Portada that faces the lookout
  const sun = new T.Vector3(),
    SUN = [(-48 * Math.PI) / 180, (37 * Math.PI) / 180];
  sun.set(Math.sin(SUN[0]) * Math.cos(SUN[1]), Math.sin(SUN[1]), -Math.cos(SUN[0]) * Math.cos(SUN[1]));
  const SH = lite ? 2048 : 8192,
    L = new T.DirectionalLight(new T.Color(1, 0.93, 0.82), 4.3);
  L.castShadow = true;
  L.shadow.mapSize.setScalar(SH);
  const sc = L.shadow.camera;
  sc.near = 100;
  sc.far = 60000;
  S.add(L, L.target, new T.HemisphereLight(new T.Color(0.52, 0.69, 1), new T.Color(0.3, 0.32, 0.27), 1.5));
  // The shadow map covers more ground when the camera is far away, and moves in steps
  let half = 0;
  const lit = new T.Vector3(1e9, 0, 0);
  const light = (x, y, z, d, force) => {
    const h = 2 ** (Math.round(Math.log2(Math.min(15000, Math.max(150, d * 0.95))) * 1.5) / 1.5);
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
  const U = { uSun: { value: sun }, uSat: { value: 1.2 }, uT: { value: 0 } };
  const HZ = 'mix(vec3(.45,.60,.82),vec3(.96,.90,.80),.05+.38*pow(max(dot(rd,uSun),0.),4.))';
  const SKY = `vec3 skyc(vec3 r){float h=max(r.y,0.);vec3 c=mix(vec3(.53,.69,.90),vec3(.045,.16,.47),1.-exp(-h*5.));c=mix(c,vec3(.93,.90,.86),.10*exp(-h*13.));
 float s=pow(max(dot(normalize(r.xz+1e-5),normalize(uSun.xz)),0.),3.);c=mix(c,vec3(1.2,1.14,1.02),.26*s*exp(-h*5.));float d=max(dot(r,uSun),0.);return c+vec3(1.5,1.35,1.1)*pow(d,60.)*.5;}
 vec3 grade(vec3 c,float s){float l=dot(c,vec3(.25,.62,.13));return max(mix(vec3(l),c,s),0.);}
 vec3 haze(vec3 c,vec3 p,float s){vec3 v=p-cameraPosition;float ds=length(v);vec3 rd=v/ds;float hh=(p.y+cameraPosition.y)*.5;float f=1.-exp(-ds*(1.8e-6+5.0e-6*exp(-max(hh,0.)/900.)));f=max(f,smoothstep(105000.,150000.,ds));return grade(mix(c,${HZ},f),mix(1.,uSat,s));}`;
  let pid = 0;
  // pos: code that moves a point of an instance (wq) and its normal (gn)
  const patch = (
    m,
    { v = '', pos = '', vm = '', f = '', col = '', nor = '', ao = '', em = '', sat = '1.' } = {},
    extra = {},
  ) => {
    const key = 'p' + ++pid;
    m.customProgramCacheKey = () => key;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, { uN: { value: noise } }, extra);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec3 vG;uniform float uT;' + v)
        .replace(
          '#include <project_vertex>',
          // Far away, the ground falls below the horizon: the curve of the Earth
          `vec4 wq=vec4(transformed,1.);vec3 gn=normal;\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;gn=normalize(mat3(instanceMatrix)*gn);\n#endif\n${pos}\nwq=modelMatrix*wq;vW=wq.xyz;vG=gn;vec3 pc=vW;vec2 cq=vW.xz-cameraPosition.xz;pc.y-=dot(cq,cq)*6.7e-8;vec4 mvPosition=viewMatrix*vec4(pc,1.);gl_Position=projectionMatrix*mvPosition;\n` +
            vm,
        )
        // Shadows need the place of the moved copy too
        .replace('#include <worldpos_vertex>', 'vec4 worldPosition=vec4(vW,1.);')
        .replace('#include <shadowmap_vertex>', '#include <shadowmap_vertex>');
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vW;varying vec3 vG;uniform vec3 uSun;uniform float uSat,uT;uniform sampler2D uN;' +
            SKY +
            f,
        )
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + col)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + nor)
        .replace('#include <aomap_fragment>', ao)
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
    // The one of the streets has two channels: half the memory
    if (!srgb) t.format = T.RGFormat;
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

  const maps = Promise.all(Object.entries(IMG).map(([k, n]) => tex(n, !k.endsWith('-r')))),
    pack = n => get(n + '.bin').then(unpack),
    later = [pack('arco' + sfx), pack('muro' + sfx), pack('trees'), pack('palms'), pack('buildings')],
    terrain = await pack('terrain' + sfx),
    G = terrain.head,
    Z = {};
  for (const k of LV) {
    const g = G[k];
    g.w = (g.cols - 1) * g.step;
    g.h = (g.rows - 1) * g.step;
  }
  for (const k of LV) Z[k] = terrain.r.grid(G[k].rows, G[k].cols, G[k].unit);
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
  };
  const im = Object.fromEntries((await maps).map((t, i) => [Object.keys(IMG)[i], t]));
  // --- Ground. The images have 2 m in the city and 10 m elsewhere. Their fourth channel says how far the shore is, so the line of the water is sharp at any distance
  const box = k => new T.Vector4(G[k].x0, G[k].z0, G[k].w, G[k].h);
  const GF = `uniform sampler2D uMid,uFar;uniform vec4 uMb,uFb;varying vec3 vTN;float nz(vec2 p){return texture2D(uN,p).r;}
#ifdef INSET
uniform sampler2D uIn,uInR;uniform vec4 uIb;
#endif
float edge(vec2 u,vec4 b,float a,float c){vec2 e=min(u,1.-u)*b.zw;return smoothstep(a,c,min(e.x,e.y));}
float wa=0.,foam=0.,town=0.;vec3 sea;
`;
  const GC = `vec3 tn=normalize(vTN);float dc=length(vW-cameraPosition),sl=1.-tn.y;
vec2 fu=(vW.xz-uFb.xy)/uFb.zw,mu=(vW.xz-uMb.xy)/uMb.zw;vec4 gt=texture2D(uFar,fu);float sd=(gt.a*255.-128.)*2.;vec2 rw=vec2(9.);
#ifndef FAR
{float k=edge(mu,uMb,60.,2500.);vec4 q=texture2D(uMid,mu);gt=mix(gt,q,k);sd=mix(sd,(q.a*255.-128.)/1.5,k);}
#ifdef INSET
{vec2 iu=(vW.xz-uIb.xy)/uIb.zw;town=edge(iu,uIb,10.,260.);vec4 q=texture2D(uIn,iu);gt=mix(gt,q,town);float cs=(q.a*255.-128.)/4.;cs=mix(cs,min(sd,cs),smoothstep(-24.,-31.,cs));sd=mix(sd,cs,town);rw=mix(rw,texture2D(uInR,iu).rg*14.-6.,town);}
#endif
#endif
// Around the rocks of La Portada the water goes on below them
sd=mix(min(sd,-2.5),sd,smoothstep(88.,96.,length(vW.xz-vec2(-3205.,-15425.))));
vec3 gc=gt.rgb;float px=max(length(dFdx(vW.xz)),length(dFdy(vW.xz)));wa=smoothstep(max(px*.8,.12),-max(px*.8,.12),sd);
#ifdef FAR
wa=smoothstep(.55,.35,gt.a);
#endif
float land=1.-wa,nf=1.-smoothstep(1500.,10000.,dc),nr=1.-smoothstep(500.,3500.,dc),n9=1.-smoothstep(120.,800.,dc);
vec2 ra=mat2(.829,.559,-.559,.829)*vW.xz,rb=mat2(.292,-.956,.956,.292)*vW.xz;
float n2=nz(rb/17.3+.3)-.5,n4=nz(rb/47.)-.5,n0=nz(rb/330.)-.5,gr=texture2D(uN,ra/43.).a-.5,g2=texture2D(uN,rb/11.).a-.5;
// Bare ground: gravel, darker stones on the slopes
float st=smoothstep(.02,.16,sl);
gc*=1.+(n2*.22+n4*.20)*nr+n0*.10*nf+(gr*.16+g2*.12)*n9;
gc*=mix(1.,.72+.56*nz(vec2(vW.x+vW.z,vW.y*2.2)/29.),st*nr*.8);
#ifdef INSET
// Streets and pavements
{vec2 sw=max(vec2(.3),min(fwidth(rw)*.8,vec2(5.))+px*.12);vec2 on=clamp(.5-rw/sw,0.,1.)*land;float wear=.86+.28*nz(vW.xz/23.)+.10*gr*nr;
gc=mix(gc,vec3(.265,.240,.205)*wear,on.y*.75);gc=mix(gc,mix(vec3(.170,.160,.146),vec3(.115,.112,.108),smoothstep(-2.6,-4.2,rw.x))*wear,on.x*.92);
float ln=smoothstep(.22+px*.5,.10,abs(rw.x+rw.x*0.+5.4))*on.x;gc=mix(gc,vec3(.45,.44,.40),ln*.35*n9);}
#endif
// Wet at the shore
#ifndef FAR
gc*=mix(1.,mix(.48,1.,smoothstep(.5,14.,sd+n2*10.)),land);
#endif
// The sea: its colour, and the white water of the image, moved by the swell
{float l=dot(gt.rgb,vec3(.3,.6,.1)),t=uT,o=-sd;float im=smoothstep(.12,.62,l),wf=clamp((l-.07)/.61,0.,.95);sea=clamp((gt.rgb-vec3(.66,.70,.70)*wf)/(1.-wf),vec3(.004,.020,.037),vec3(.024,.098,.118));
float a=nz(vW.xz/31.+vec2(t*.012,-t*.007)),b=nz(vW.zx/9.3-vec2(t*.016,t*.011)),c=nz(ra/19.7+vec2(-t*.006,t*.005));
float web=smoothstep(.40,.62,a*.42+b*.36+c*.22+im*.34-.04);
vec2 sq=vec2(dot(vW.xz,vec2(.62,-.78)),dot(vW.xz,vec2(.78,.62)));float str=nz(vec2(sq.x/61.,sq.y/15.)+vec2(a*.35,-t*.004))*.42+b*.3+c*.28,tx=(str-.5)*1.9+.5,h=1.0-im*im*.62;
float br=smoothstep(.25,.85,.5+.5*sin(o*.15-t*.4+nz(vW.xz/140.)*9.));foam=mix(im*im*.55,smoothstep(h,h+.36,tx)*(.35+.55*b),nr)*mix(.42,1.,br);foam*=mix(1.,.45+.85*smoothstep(.36,.62,nz(rb/13.3+vec2(t*.006,-t*.005))*.6+nz(ra/7.1-vec2(t*.008,t*.006))*.4),n9);
#ifndef FAR
// Waves that come in: white lines along the shore
float ph=o*.075-t*.42+nz(vW.xz/190.)*9.,cr=pow(.5+.5*sin(ph),9.);float reach=smoothstep(85.,20.,o)*smoothstep(-1.,3.,o);
foam=max(foam,cr*reach*smoothstep(.34,.60,nz(vW.xz/73.+t*.003)*.6+b*.4)*(.45+.55*web));
foam=max(foam,smoothstep(7.,.5,o+n2*9.+1.5*sin(t*.42+n4*20.))*(.35+.65*web)*.8);
#endif
// Still water in the port and by the old pier
#ifdef INSET
{vec2 h0=smoothstep(vec2(-1185.,-60.),vec2(-1150.,40.),vW.xz)*smoothstep(vec2(-740.,900.),vec2(-780.,850.),vW.xz),h1=smoothstep(vec2(-335.,-560.),vec2(-290.,-420.),vW.xz)*smoothstep(vec2(60.,-180.),vec2(40.,-200.),vW.xz);float cl=max(h0.x*h0.y,h1.x*h1.y);foam*=1.-.96*cl;sea=mix(sea,vec3(.0075,.040,.056),cl*.85);}
#endif
foam*=wa;sea=mix(sea,vec3(.028,.120,.135),im*.6*nr);}
gc=mix(gc,sea,wa);
diffuseColor.rgb=gc*1.08;`;
  const GN = `{float k1=1.-smoothstep(1500.,9000.,dc),k2=1.-smoothstep(200.,1500.,dc);
vec2 a=(texture2D(uN,rb/61.).gb-.5)*.30*st*k1+(texture2D(uN,ra/19.).gb-.5)*(.10+.30*st)*k2;
vec3 n=normalize(tn-vec3(a.x,0.,a.y)*(1.-wa));
n=normalize(mix(n,vec3(0.,1.,0.),wa));normal=normalize((viewMatrix*vec4(n,0.)).xyz);}`;
  // Water: the sky on small waves over the colour of the water, and the light of the sun. The swell comes from the south-west
  const GE = `if(wa>.01){vec3 V=cameraPosition-vW;float ds=length(V);V/=ds;vec2 p=vW.xz;float t=uT,f0=1.-smoothstep(200.,1500.,ds),f1=1.-smoothstep(1500.,12000.,ds);
vec2 q=(texture2D(uN,p/9.+vec2(t*.05,t*.03)).gb-.502)*.26*f0+(texture2D(uN,p/47.+vec2(t*.018,-t*.012)).gb-.502)*.22*f1+(texture2D(uN,p/330.+vec2(t*.0035,t*.002)).gb-.502)*.13+(texture2D(uN,p/2100.+vec2(t*.0008,0.)).gb-.502)*.03;
vec2 sw=vec2(.78,-.62);q+=sw*.045*cos(dot(p,sw)*.052-t*.55+nz(p/410.)*7.)*f1;
vec3 N=normalize(vec3(-q.x,1.,-q.y));float nv=max(dot(N,V),.02),F=.02+.98*pow(1.-nv,5.);F=min(F,mix(.60,.36,smoothstep(300.,6000.,ds)));vec3 r=reflect(-V,N);r.y=abs(r.y)+.08*smoothstep(300.,3000.,ds);r=normalize(r);vec3 h=normalize(V+uSun);float sh=mix(600.,90.,smoothstep(300.,9000.,ds)),gl=pow(max(dot(N,h),0.),sh)*sh*.004;
vec3 wc=sea*1.5*(1.-.4*pow(1.-nv,3.))*(1.+.16*(nz(p/vec2(900.,400.))-.5))+skyc(r)*F*.62+vec3(1.,.93,.8)*min(gl,2.)*(.08+F*1.4);
float shd=dot(reflectedLight.directDiffuse,vec3(.33))/max(dot(diffuseColor.rgb,vec3(.33)),.001);float lt=smoothstep(0.,.5,shd);wc*=mix(.55,1.,lt);
wc=mix(wc,vec3(.80,.84,.85)*mix(.42,1.,lt)*(.80+.3*nz(p/3.1+t*.01)),min(foam,1.)*.92);outgoingLight=mix(outgoingLight,wc,wa);}`;
  const ex = {
      uMid: { value: im.mid },
      uFar: { value: im.far },
      uMb: { value: box('mid') },
      uFb: { value: box('far') },
    },
    mat = k => {
      const m = new T.MeshLambertMaterial(),
        i = k === 'city' ? k : null;
      m.defines = { ...(k === 'far' && { FAR: 1 }), ...(i && { INSET: 1 }) };
      return patch(
        m,
        { v: 'varying vec3 vTN;', vm: 'vTN=normal;', f: GF, col: GC, nor: GN, em: GE },
        { ...ex, ...(i && { uIn: { value: im[i] }, uInR: { value: im[i + '-r'] }, uIb: { value: box(i) } }) },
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
      P[i * 3 + 1] = h(c0 + c, r0 + r) - d - (skip && skip(x, z) ? Math.max(12, s * 1.5) : 0);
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
 float ru=smoothstep(.50,.72,texture2D(uN,vW.xz/17.+id).r*.7+sh*.3*fl+.15*(1.-fl))*step(.35,i2);cc=mix(cc,vec3(.19,.080,.042)*(.7+.6*n1),ru*.38);cc*=.86+.28*n1;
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
  const [arch, wall, own, palm, plan] = await Promise.all(later);
  // The highest roof in each square of 20 m: the camera stays over it
  const RF = ['city'].map(k => {
    const g = G[k],
      w = Math.ceil(g.w / 20),
      h = Math.ceil(g.h / 20);
    return { x0: g.x0, z0: g.z0, w, h, a: new Float32Array(w * h) };
  });
  const mark = (x, z, y) => {
    for (const r of RF) {
      const j = Math.floor((x - r.x0) / 20),
        i = Math.floor((z - r.z0) / 20);
      if (j >= 0 && i >= 0 && j < r.w && i < r.h && y > r.a[i * r.w + j]) r.a[i * r.w + j] = y;
    }
  };
  // m: how far around, in squares
  const roof = (x, z, m = 1) => {
    let y = 0;
    for (const r of RF) {
      const j = Math.floor((x - r.x0) / 20),
        i = Math.floor((z - r.z0) / 20);
      for (let b = Math.max(0, i - m); b <= Math.min(r.h - 1, i + m); b++)
        for (let a = Math.max(0, j - m); a <= Math.min(r.w - 1, j + m); a++) y = Math.max(y, r.a[b * r.w + a]);
    }
    return y;
  };
  const blocks = [];
  const buildings = async () => {
    const { head, r } = plan,
      BT = head.tiles,
      nb = BT.reduce((a, t) => a + t[0], 0),
      np = BT.reduce((a, t) => a + t[1], 0),
      B = { n: r.raw(nb, 1), z: r.diff(nb, 2), d: r.raw(nb, 2), h: r.raw(nb, 2) };
    for (const k of ['k', 'wr', 'wg', 'wb', 'tr', 'tg', 'tb', 's']) B[k] = Uint8Array.from(r.raw(nb, 1));
    const X = r.diff(np, 2),
      Y = r.diff(np, 2);
    let b0 = 0,
      p0 = 0;
    const jobs = BT.map(([n, p, ox, oz, y0]) => {
      const b = {};
      for (const k in B) b[k] = B[k].slice(b0, b0 + n);
      const j = { id: [ox, y0, oz], b, x: X.slice(p0, p0 + p), z: Y.slice(p0, p0 + p), cut: lite ? 45 : 0 };
      for (let i = 0, q = 0; i < n; i++) {
        const y = y0 + (b.z[i] + b.d[i] + b.h[i]) / 20;
        for (let e = q + b.n[i]; q < e; q++) mark(ox + j.x[q] / 20, oz + j.z[q] / 20, y);
      }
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
          o.position.set(...d.id);
          S.add(o);
          blocks.push(o);
        }
        w.terminate();
      }),
    );
  };
  await buildings();
  const tools = { S, T, patch, height, lite, free, inside, G, U, noise, SKY },
    // No woods here, only the trees of the map
    none = { head: { rows: 4, cols: 4, x0: 0, z0: 0, step: 10 }, r: { raw: n => new Uint8Array(n) } },
    plant = createWoods(tools, none, own, ex),
    rock = createRock(tools, arch, wall),
    ruins = createRuins({ ...tools, mark }),
    birds = createBirds(tools),
    centre = createCentre({ ...tools, mark }),
    palms = (({ head: h, r }) => {
      const x = r.diff(h.n, 4),
        z = r.diff(h.n, 4),
        t = r.raw(h.n, 1);
      return createPalms(
        tools,
        Array.from(t, (v, i) => [h.x0 + x[i] / 5, h.z0 + z[i] / 5, v / 10]),
      );
    })(palm);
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
        `void main(){vec3 r=normalize(d),rd=r,c=skyc(r);if(r.y>0.){vec2 p=r.xz/(r.y+.06);float a=texture2D(uN,p*.045+uT*.00006).r*.62+texture2D(uN,p*.17+.4).r*.38;float k=smoothstep(.56,.78,a)*smoothstep(0.,.07,r.y);c=mix(c,vec3(1.05,1.02,1.)*(1.15-.35*a),k*.5);}
 c=mix(${HZ},c,smoothstep(-.012,.045,r.y));gl_FragColor=vec4(grade(c,mix(1.,uSat,.5)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;}`,
    }),
  );
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  S.add(sky);
  const shot = (p, t, fov) => {
    cam.position.set(...p);
    cam.fov = fov;
    const alt = Math.max(4, p[1] - height(p[0], p[2])),
      d = Math.hypot(t[0] - p[0], t[1] - p[1], t[2] - p[2]);
    cam.near = Math.min(300, Math.max(1.5, Math.min(alt, d) * 0.12));
    cam.updateProjectionMatrix();
    cam.lookAt(...t);
    cam.updateMatrixWorld();
    sky.position.copy(cam.position);
    // Points about two pixels apart on the screen are enough
    const px = (2 * Math.tan((fov * Math.PI) / 360)) / R.domElement.height;
    for (const o of tiles) {
      const e = (o.s * (lite ? 0.6 : 1)) / (Math.max(1, o.c.distanceTo(cam.position) - o.r) * px);
      o.m.geometry = o.G4[e > 2.2 ? 0 : e > 1.1 ? 1 : e > 0.55 ? 2 : 3];
    }
    // Far away the houses are smaller than a pixel
    for (const o of blocks) {
      const q = o.geometry.boundingSphere,
        e = Math.hypot(
          o.position.x + q.center.x * 0.05 - p[0],
          p[1] - o.position.y,
          o.position.z + q.center.z * 0.05 - p[2],
        );
      o.visible = e < 15000;
    }
    birds(cam.position);
    centre(cam.position, px);
    const p1 = palms(cam.position),
      fresh = plant(cam.position, fov) || p1;
    light(t[0], t[1], t[2], d, fresh);
    R.render(S, cam);
  };
  const resize = (w, h) => {
    R.setSize(w, h, false);
    cam.aspect = w / h;
  };
  // Nothing between the camera and a point. The steps grow with the distance: a hill close by hides more than one far away. roofs: metres near the point where houses do not count, or null to look at hills only
  const seen = (x, y, z, roofs = null) => {
    const p = cam.position,
      d = Math.hypot(x - p.x, z - p.z);
    for (let s = 20; s < d - 30; s += Math.max(roofs == null ? 40 : 14, s * 0.03)) {
      const t = s / d,
        a = p.x + (x - p.x) * t,
        b = p.z + (z - p.z) * t,
        // The curve of the Earth lowers the far end more than what is on the way
        h = p.y + (y - p.y - d * d * 6.7e-8) * t + s * s * 6.7e-8;
      if (h < height(a, b) - 6 || (roofs != null && d - s > roofs && h < roof(a, b, 0))) return false;
    }
    return true;
  };
  return {
    R,
    S,
    height,
    ground: height,
    roof,
    seen,
    cam,
    shot,
    resize,
    T,
    get busy() {
      return plant.busy;
    },
    time: t => (U.uT.value = t),
  };
}
