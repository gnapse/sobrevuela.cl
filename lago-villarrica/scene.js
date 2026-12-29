import { startMap } from '../portada/mapas.js';
import { trimLayer } from '../portada/bordes.js';
import { detailsEnabled } from '../portada/detalle.js';
// Scene of lake Villarrica. Metres from the crater of the volcano: x east, y altitude above sea level, z south.
import * as T from 'three';
import { sunShadow } from '../portada/sombra.js';
import { unpack } from '../portada/unpack.js';
import { createWoods } from '../portada/bosque.js';
import { stones } from './piedra.js';
import { works } from '../portada/obra.js';
import { createShores } from './orillas.js';
const D = 'data/web/';
// Grids of heights, from the finest to the horizon. IN: which ones cut a hole in each
const LV = ['crater', 'villa', 'pucon', 'cone', 'mid', 'far'],
  TOWNS = ['villa', 'pucon'],
  IN = { cone: ['crater'], mid: ['villa', 'pucon', 'cone'], far: ['mid'] };
// lite: for phones, which have far less graphics memory. Images at half size, half the points of the ground, a smaller shadow map
export async function createScene(canvas, W, H, progress = () => {}, { lite = false } = {}) {
  const houses = detailsEnabled ? [] : null;
  const sfx = lite ? '-m' : '',
    IMG = Object.fromEntries(['crater', ...TOWNS, 'mid', 'far', ...TOWNS.map(k => k + '-r')].map(n => [n, n + sfx])),
    files = [
      'terrain' + sfx + '.bin',
      'crater' + sfx + '.bin',
      'woods.bin',
      'trees.bin',
      'buildings.bin',
      ...Object.values(IMG).map(n => n + '.avif'),
    ],
    sizes = await (await fetch(D + 'index.json')).json(),
    get = await startMap(D, files, progress, sizes);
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
  const S = new T.Scene(),
    cam = new T.PerspectiveCamera(30, W / H, 20, 420000);
  // Afternoon in summer: the sun comes from the north-west and lights the side of the volcano that the towns see
  const sun = new T.Vector3(),
    SUN = [(-50 * Math.PI) / 180, (46 * Math.PI) / 180];
  sun.set(Math.sin(SUN[0]) * Math.cos(SUN[1]), Math.sin(SUN[1]), -Math.cos(SUN[0]) * Math.cos(SUN[1]));
  const SH = lite ? 2048 : 8192,
    L = new T.DirectionalLight(new T.Color(1, 0.93, 0.82), 4.3);
  const sc = L.shadow.camera;
  sc.near = 100;
  sc.far = 60000;
  sunShadow(R, L, SH);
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
  // haze: the ground ends in haze at the edge of the far grid (FAR in grid.py)
  const HZ = 'mix(vec3(.45,.60,.82),vec3(.96,.90,.80),.05+.38*pow(max(dot(rd,uSun),0.),4.))';
  const SKY = `vec3 skyc(vec3 r){float h=max(r.y,0.);vec3 c=mix(vec3(.53,.69,.90),vec3(.045,.16,.47),1.-exp(-h*5.));c=mix(c,vec3(.93,.90,.86),.10*exp(-h*13.));
 float s=pow(max(dot(normalize(r.xz+1e-5),normalize(uSun.xz)),0.),3.);c=mix(c,vec3(1.2,1.14,1.02),.26*s*exp(-h*5.));float d=max(dot(r,uSun),0.);return c+vec3(1.5,1.35,1.1)*pow(d,60.)*.5;}
 vec3 grade(vec3 c,float s){float l=dot(c,vec3(.25,.62,.13));return max(mix(vec3(l),c,s),0.);}
 vec3 haze(vec3 c,vec3 p,float s){vec3 v=p-cameraPosition;float ds=length(v);vec3 rd=v/ds;float hh=(p.y+cameraPosition.y)*.5;float f=1.-exp(-ds*(2.2e-6+8.5e-6*exp(-max(hh,0.)/900.)));vec2 eg=min(p.xz-vec2(-150000.,-130000.),vec2(150000.,130000.)-p.xz);f=max(f,1.-smoothstep(3000.,38000.,min(eg.x,eg.y)));return grade(mix(c,${HZ},f),mix(1.,uSat,s));}`;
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
  const tex = async (n, format = T.RGBAFormat, blob = get(n + '.avif')) => {
    const im = await createImageBitmap(await blob, {
        imageOrientation: 'none',
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      }),
      t = new T.Texture(im);
    t.flipY = false;
    t.generateMipmaps = true;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.format = format;
    if (format === T.RGBAFormat) t.colorSpace = T.SRGBColorSpace;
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

  const maps = Promise.all(Object.entries(IMG).map(([k, n]) => tex(n, k.endsWith('-r') ? T.RGFormat : T.RGBAFormat))),
    pack = n => get(n + '.bin').then(unpack),
    later = [pack('woods'), pack('trees'), pack('buildings')],
    [terrain, crater] = await Promise.all(['terrain', 'crater'].map(n => pack(n + sfx))),
    G = { ...terrain.head, crater: crater.head.ground },
    Z = {};
  for (const k of LV) {
    const g = G[k];
    g.w = (g.cols - 1) * g.step;
    g.h = (g.rows - 1) * g.step;
  }
  for (const k of [...TOWNS, 'cone', 'mid', 'far']) Z[k] = terrain.r.grid(G[k].rows, G[k].cols, G[k].unit);
  Z.crater = crater.r.grid(G.crater.rows, G.crater.cols, G.crater.unit);
  for (let i = 0; i < Z.crater.length; i++) Z.crater[i] += G.crater.base;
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
  // --- Ground. The images have 2.5 m in the towns, 10 m elsewhere, and half a metre in the crater, which is painted by hand. Their fourth channel says how far the shore is, so the line of the water is sharp at any distance
  const box = k => new T.Vector4(G[k].x0, G[k].z0, G[k].w, G[k].h);
  const GF = `uniform sampler2D uMid,uFar;uniform vec4 uMb,uFb;varying vec3 vTN;float nz(vec2 p){return texture2D(uN,p).r;}
#ifdef INSET
uniform sampler2D uIn,uInR;uniform vec4 uIb;
#endif
#ifdef CRATER
uniform sampler2D uNear,uStone;uniform vec4 uNb;
// Broken lava on any slope, from three sides. xyz: slope, w: joints and tone
vec4 stone(vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;vec4 A=texture2D(uStone,p.xz/15.),B=texture2D(uStone,p.zy/vec2(15.,26.)+.31),C=texture2D(uStone,p.xy/vec2(15.,26.)+.67);vec3 a=vec3(A.g-.5,0.,A.b-.5)*w.y+vec3(0.,B.b-.5,B.g-.5)*w.x+vec3(C.g-.5,C.b-.5,0.)*w.z;return vec4(a,(.58+.42*A.r)*(.6+.62*A.a)*w.y+(.58+.42*B.r)*(.6+.62*B.a)*w.x+(.58+.42*C.r)*(.6+.62*C.a)*w.z);}
#endif
float edge(vec2 u,vec4 b,float a,float c){vec2 e=min(u,1.-u)*b.zw;return smoothstep(a,c,min(e.x,e.y));}
float wa=0.,rk=0.,veg=0.,sn=0.,own=0.,stk=0.;vec3 stn=vec3(0.);
`;
  const GC = `vec3 tn=normalize(vTN);float dc=length(vW-cameraPosition),sl=1.-tn.y;
vec2 fu=(vW.xz-uFb.xy)/uFb.zw,mu=(vW.xz-uMb.xy)/uMb.zw;vec4 gt=texture2D(uFar,fu);float sd=(gt.a*255.-128.)*2.;vec2 rw=vec2(9.);
#ifndef FAR
{float k=edge(mu,uMb,60.,2500.);vec4 q=texture2D(uMid,mu);gt=mix(gt,q,k);sd=mix(sd,(q.a*255.-128.)/1.5,k);}
#ifdef INSET
{vec2 iu=(vW.xz-uIb.xy)/uIb.zw;float k=edge(iu,uIb,10.,260.);vec4 q=texture2D(uIn,iu);gt=mix(gt,q,k);sd=mix(sd,(q.a*255.-128.)/4.,k);rw=mix(rw,texture2D(uInR,iu).rg*14.-6.,k);}
#endif
#ifdef CRATER
{vec2 nu=(vW.xz-uNb.xy)/uNb.zw;own=edge(nu,uNb,4.,90.);gt.rgb=mix(gt.rgb,texture2D(uNear,nu).rgb,own);}
#endif
#endif
vec3 gc=gt.rgb;float px=max(length(dFdx(vW.xz)),length(dFdy(vW.xz)));wa=smoothstep(max(px*.8,.12),-max(px*.8,.12),sd);
#ifdef FAR
wa=smoothstep(.55,.35,gt.a);
#endif
float land=1.-wa,lum=dot(gc,vec3(.3,.6,.1)),nf=1.-smoothstep(1500.,10000.,dc),nr=1.-smoothstep(600.,4500.,dc),n9=1.-smoothstep(200.,1300.,dc);
sn=smoothstep(.17,.42,lum+(nz(vW.xz/37.)*.5+nz(vW.zx/13.)*.5-.5)*.28*nr*smoothstep(.06,.2,lum))*smoothstep(.20,.07,abs(gc.r-gc.b))*land*smoothstep(1100.,1400.,vW.y);
veg=smoothstep(.002,.012,gc.g-max(gc.r,gc.b*1.05))*(1.-sn)*land*(1.-smoothstep(1500.,1800.,vW.y));
// Two turned copies of the noise, so that no weave shows
vec2 ra=mat2(.829,.559,-.559,.829)*vW.xz,rb=mat2(.292,-.956,.956,.292)*vW.xz;
float n1=nz(ra/67.)-.5,n2=nz(rb/17.3+.3)-.5,n3=nz(ra/31.)-.5,n4=nz(rb/12.7)-.5,n0=nz(rb/330.)-.5,gr=texture2D(uN,ra/43.).a-.5,crw=nz(ra/43.)*.55+nz(rb/19.)*.45;
// The forest as the image sees it from above is dark: from the side, the crowns are in the sun
float dk=smoothstep(.075,.045,gc.g);
vec3 fo=gc*mix(vec3(1.06,1.,.90),vec3(1.42,1.32,1.05),dk)*(1.+(crw-.5)*mix(.5,1.5,dk)*nf)*(1.+n0*.25);
vec3 dry=gc*(1.+(n2*.20+n4*.16)*nr+gr*.12*n9);
// Lava, ash and snow of the volcano: gullies run down, away from the crater
float rad=length(vW.xz),an=atan(vW.z,vW.x),high=smoothstep(900.,1400.,vW.y)*(1.-veg);
#ifdef CONE
float g1=nz(vec2(an*2.4,rad/2600.+an*.3))-.5,g2=nz(vec2(an*7.,rad/900.))-.5;
#else
float g1=n1,g2=n2;
#endif
vec3 la=gc*(1.+(g1*.35+g2*.42+n2*.22)*nf+(n3*.3+n4*.34+gr*.2*(1.-smoothstep(60.,420.,dc)))*nr);
la=mix(la,vec3(dot(la,vec3(.4,.45,.15)))*vec3(1.07,1.,.93),.72*(1.-own));gc=mix(mix(dry,la,high),fo,veg*(1.-own));
// Snow and ice: white, a little blue in the hollows
float w1=nz(vec2(ra.x/210.,ra.y/54.))-.5,w2=nz(rb/24.)-.5;
vec3 ic=mix(vec3(.80,.85,.92),gt.rgb*vec3(.96,1.,1.04),.6)*(1.+(w1*.16+w2*.10+g1*.12+g2*.08)*nf);
gc=mix(gc,ic,sn);
#ifdef CRATER
// Blocks of half a metre and of two metres on the walls. The paint already has its own light and shade
{float bl=smoothstep(.36,.54,lum+(n4*.22+n2*.12+(nz(rb/3.7)-.5)*.34+(nz(ra/1.9)-.5)*.16*n9)*smoothstep(.05,.25,lum)*smoothstep(.85,.55,lum));stk=own*(1.-bl)*mix(.45,1.,smoothstep(.10,.34,sl))*(.45+.55*smoothstep(.38,.60,nz(rb/29.)*.6+nz(ra/9.)*.4));vec4 q=stone(vW+(nz(ra/5.3)-.5)*.5,tn),e=stone(vW/3.9+3.,tn);
q.xyz+=e.xyz*.8;q.w*=.35+.85*e.w;
#ifndef LITE
{float k=1.-smoothstep(60.,220.,dc);if(k*stk>.02){vec4 c=stone(vW.zyx*2.6+7.,tn.zyx);q.xyz+=c.zyx*k*.55;q.w*=mix(1.,.45+.75*c.w,k*.7);}}
#endif
stn=q.xyz;vec3 pc=gt.rgb*(1.+(n4*.16+gr*.10)*nr)*mix(1.,(.34+.92*q.w)*(.78+.44*nz(rb/3.1)),stk);
gc=mix(gc,mix(pc,ic*(1.+n4*.08),bl),own);sn=mix(sn,bl,own);}
#endif
#ifdef INSET
// Streets and pavements
{vec2 sw=max(vec2(.3),min(fwidth(rw)*.8,vec2(5.))+px*.12);vec2 on=clamp(.5-rw/sw,0.,1.)*land;float wear=.88+.24*nz(vW.xz/23.)+.10*gr*nr;
gc=mix(gc,vec3(.225,.215,.195)*wear,on.y*.85);gc=mix(gc,mix(vec3(.150,.148,.142),vec3(.110,.109,.108),smoothstep(-2.6,-4.2,rw.x))*wear,on.x);}
#endif
#ifndef FAR
// Wet at the shore. The beaches of the lake are dark: volcanic sand
gc*=mix(.62,1.,smoothstep(.2,mix(2.5,6.,nz(rb/60.)),sd+n4*2.))*land+wa;
#endif
rk=(1.-sn)*(1.-veg)*land;gc=mix(gc,gt.rgb,wa);
diffuseColor.rgb=gc*1.1;`;
  const GN = `{float k1=1.-smoothstep(3000.,14000.,dc),k2=1.-smoothstep(300.,2000.,dc);
vec2 a=(texture2D(uN,rb/19.).gb-.5)*.16*k2*rk*(1.-own*.8);
a+=((texture2D(uN,ra/67.).gb-.5)*.30*k1+(texture2D(uN,rb/19.).gb-.5)*.22*k2)*rk*high*(1.-own*.8);
a+=((texture2D(uN,ra/43.).gb-.5)*1.0+(texture2D(uN,rb/19.).gb-.5)*.8)*veg*k1*(1.-own)*mix(.25,1.,dk);
a+=((texture2D(uN,vec2(ra.x/210.,ra.y/54.)).gb-.5)*.26+(texture2D(uN,rb/24.).gb-.5)*.16)*sn*k1;
vec3 n=normalize(tn-vec3(a.x,0.,a.y));
#ifdef CONE
{vec2 tg=vec2(-vW.z,vW.x)/max(rad,1.);float s1=texture2D(uN,vec2(an*2.4,rad/2600.+an*.3)).g-.5,s2=texture2D(uN,vec2(an*7.,rad/900.)).g-.5;n=normalize(n-vec3(tg.x,0.,tg.y)*(s1*.7+s2*.6)*k1*(rk*high+sn*.42)*smoothstep(150.,900.,rad)*(1.-own));}
#endif
n=normalize(n+vec3(texture2D(uN,ra/4.9+n4).g-.5,0.,texture2D(uN,rb/6.3).b-.5)*.5*rk*high*(1.-stk)*(1.-smoothstep(150.,700.,dc)));
#ifdef CRATER
n=normalize(n-stn*stk*1.7*(1.-smoothstep(200.,900.,dc)*.6));
#endif
n=normalize(mix(n,vec3(0.,1.,0.),wa));normal=normalize((viewMatrix*vec4(n,0.)).xyz);}`;
  // Water: the sky on small waves over the colour of the water, and the light of the sun
  const GE = `if(wa>.01){vec3 V=cameraPosition-vW;float ds=length(V);V/=ds;vec2 p=vW.xz;float t=uT,f0=1.-smoothstep(200.,1500.,ds),f1=1.-smoothstep(1500.,12000.,ds);
vec2 q=(texture2D(uN,p/9.+vec2(t*.05,t*.03)).gb-.502)*.24*f0+(texture2D(uN,p/47.+vec2(t*.018,-t*.012)).gb-.502)*.17*f1+(texture2D(uN,p/330.+vec2(t*.0035,t*.002)).gb-.502)*.10+(texture2D(uN,p/2100.+vec2(t*.0008,0.)).gb-.502)*.03;
vec3 N=normalize(vec3(-q.x,1.,-q.y));float nv=max(dot(N,V),.02),F=.02+.98*pow(1.-nv,5.);F=min(F,mix(.60,.36,smoothstep(300.,6000.,ds)));vec3 r=reflect(-V,N);r.y=abs(r.y)+.08*smoothstep(300.,3000.,ds);r=normalize(r);vec3 h=normalize(V+uSun);float sh=mix(600.,90.,smoothstep(300.,9000.,ds)),gl=pow(max(dot(N,h),0.),sh)*sh*.004;
vec3 wc=gt.rgb*1.3*(1.-.4*pow(1.-nv,3.))*(1.+.10*(nz(p/vec2(1900.,700.))-.5))+skyc(r)*F*.6+vec3(1.,.93,.8)*min(gl,2.)*(.08+F*1.4);
float shd=dot(reflectedLight.directDiffuse,vec3(.33))/max(dot(diffuseColor.rgb,vec3(.33)),.001);wc*=mix(.62,1.,smoothstep(0.,.5,shd));outgoingLight=mix(outgoingLight,wc,wa);}`;
  const ex = {
      uMid: { value: im.mid },
      uFar: { value: im.far },
      uMb: { value: box('mid') },
      uFb: { value: box('far') },
    },
    stone = { value: stones(T, Math.min(4, aniso)) },
    mat = k => {
      const m = new T.MeshLambertMaterial(),
        town = TOWNS.includes(k),
        c = k === 'crater';
      m.defines = {
        ...(k === 'far' && { FAR: 1 }),
        ...(town && { INSET: 1 }),
        ...(c && { CRATER: 1 }),
        ...((c || k === 'cone') && { CONE: 1 }),
        ...(lite && { LITE: 1 }),
      };
      return patch(
        m,
        { v: 'varying vec3 vTN;', vm: 'vTN=normal;', f: GF, col: GC, nor: GN, em: GE },
        {
          ...ex,
          ...(town && { uIn: { value: im[k] }, uInR: { value: im[k + '-r'] }, uIb: { value: box(k) } }),
          ...(c && { uStone: stone, uNear: { value: im[k] }, uNb: { value: box(k) } }),
        },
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
      P[i * 3 + 1] = h(c0 + c, r0 + r) - d - (skip ? skip(x, z) : 0);
      P[i * 3 + 2] = z;
      // The last cell of a grid is flatter than it should be. The edge takes the slope from one step inside, or it draws a pale line on the snow
      const X = Math.min(g.cols - 3, Math.max(2, c0 + c)),
        Y = Math.min(g.rows - 3, Math.max(2, r0 + r)),
        a = (h(X - 1, Y) - h(X + 1, Y)) / (2 * s),
        b = (h(X, Y - 1) - h(X, Y + 1)) / (2 * s),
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
      // The crater is a hundred metres deep: the coarse ground under it has to go lower than that
      skip =
        up &&
        ((x, z) =>
          k !== 'far' && inside('crater', x, z, g.step * 0.6)
            ? 300
            : up.some(u => inside(u, x, z, g.step * 0.6))
              ? Math.max(12, g.step * 1.5)
              : 0);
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
  // The centre. Upper floors of 3 m, drawn in six ways, over shops of 3.6 m
  float sy=floor(K-199.5),hv=v-3.6,bay=sy<.5?1.45:sy<1.5?3.3:sy<2.5?2.75:sy<3.5?2.6:sy<4.5?3.2:5.2;q=vec2(vF.x/bay,hv/3.);fw=fwidth(q);vec2 fr=fract(q),c=floor(q);
  float r=h1(c+id*31.),fy=1.-smoothstep(.35,.9,fw.y),fx=1.-smoothstep(.35,.9,fw.x),fade=min(fx,fy);vec2 e=fw*.7+.004;
  float st=texture2D(uN,vec2(vF.x/9.+id,v/70.)).r;cc*=.84+.28*st;cc=mix(cc,cc*vec3(.60,.58,.54),smoothstep(.56,.78,st)*.5);
  vec3 gl=mix(vec3(.030,.037,.045),vec3(.20,.185,.16),step(.74,fract(r*7.))*.75*fx),white=vec3(.66,.65,.61),up=cc;float w=0.;
  if(sy<.5){w=bx(vec2(.5,fr.y),vec2(-9.,.34),vec2(9.,.84),e);float mu=smoothstep(.45,.49,abs(fr.x-.5))*fx;up=mix(cc*(1.+.12*step(.90,fr.y)),mix(gl,white*.8,mu),w);w*=1.-mu;}
  else if(sy<1.5){float p=smoothstep(.36,.40,abs(fr.x-.5));w=bx(fr,vec2(.18,.22),vec2(.82,.80),e);float mu=smoothstep(.025+fw.x,.0,abs(abs(fr.x-.5)-.11));up=mix(cc*.82,cc*1.12,p*fx);up=mix(up,mix(gl,white*.6,mu*.8),w*fx);w*=1.-mu;}
  else if(sy<2.5){w=bx(fr,vec2(.16,.30),vec2(.84,.80),e);float o=bx(fr,vec2(.12,.26),vec2(.88,.84),e),mu=smoothstep(.03+fw.x,.0,abs(fr.x-.5));up=mix(mix(cc,white,o),mix(gl,white,mu),w);up=mix(cc*.92,up,fx);w*=1.-mu;}
  else if(sy<3.5){w=bx(fr,vec2(.30,.14),vec2(.70,.78),e);float o=bx(fr,vec2(.22,.08),vec2(.78,.88),e),co=smoothstep(.05,.03,abs(fr.y-.97));up=mix(cc*(1.+.18*max(co,o)),gl,w);up=mix(cc*.86,up,fx);}
  else if(sy<4.5){w=bx(fr,vec2(.30,.34),vec2(.70,.78),e);up=mix(cc,gl,w);up=mix(cc*.86,up,fx);}
  else{w=step(.86,r)*bx(fr,vec2(.06,.20),vec2(.94,.80),e);float g=step(r,.22);up=mix(cc*(1.-.14*smoothstep(.47,.49,abs(fr.x-.5))*fx),g>.5?vec3(.10,.17,.05):gl,max(w,g*fx));}
  up=mix(cc*.72,up,fy);w*=fade;
  // the shops
  float W=mix(4.2,7.5,i2),sx=vF.x/W,si=floor(sx),sf=fract(sx),a=h1(vec2(si,id*57.)),wx=fwidth(sx),fs=1.-smoothstep(.12,.4,wx);
  vec3 sg=a<.18?vec3(.42,.045,.040):a<.32?vec3(.040,.110,.33):a<.42?vec3(.62,.42,.05):a<.52?vec3(.05,.20,.10):a<.70?vec3(.60,.59,.56):a<.85?vec3(.05,.052,.058):cc*.8;
  float in2=smoothstep(.485,.47,abs(sf-.5)),sh=step(.80,fract(a*13.)),md=smoothstep(.03+wx*2.,.0,abs(abs(sf-.5)-.17));
  vec3 lo=mix(vec3(.045,.050,.056)+vec3(.10,.085,.06)*step(.45,fract(a*29.))*smoothstep(2.6,.8,v),vec3(.33,.33,.32)*(.86+.14*step(.5,fract(v*9.))),sh);lo=mix(lo,vec3(.30),md*(1.-sh)*.8);lo=mix(vec3(.16,.15,.14),lo,smoothstep(.25,.33,v));
  lo=mix(lo,sg,smoothstep(2.50,2.56,v)*smoothstep(3.32,3.26,v));lo=mix(cc*.86,lo,in2*smoothstep(3.36,3.30,v));lo=mix(mix(cc*.5,vec3(.10),.4),lo,fs);lo*=mix(1.,.62,smoothstep(1.4,2.5,v)*smoothstep(2.52,2.48,v));
  float low=smoothstep(3.62,3.58,v);cc=mix(up,lo,low);win=mix(w,in2*(1.-sh)*fs*smoothstep(2.5,2.4,v)*step(.3,v),low);
  float un=smoothstep(.03,-.03,v);cc=mix(cc,vec3(.17,.16,.15),un);win*=1.-un;cc*=mix(.74,1.,smoothstep(-1.,5.,v));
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
  const [wood, own, plan] = await Promise.all(later);
  // The highest roof in each square of 20 m: the camera stays over it
  const RF = TOWNS.map(k => {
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
      const j = {
        trim: !!houses,
        id: [ox, y0, oz],
        b,
        x: X.slice(p0, p0 + p),
        z: Y.slice(p0, p0 + p),
        cut: lite ? 45 : 0,
      };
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
          if (d.houses?.length) houses.push(...d.houses);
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
  progress(0.84, 'Preparando la primera vista…');
  const detail = trimLayer(S, cam, houses, lite, new URL('./detail.worker.js', import.meta.url));

  const tools = { S, T, patch, height, lite, free, inside, G, U, noise, SKY },
    plant = createWoods(tools, wood, own, ex),
    build = works({ patch }),
    shores = createShores({ height, m: build.m, lite });
  // Soft shade under the eaves and in the corners of the hotel
  const [lo, box3] = shores.shade;
  build.dark(0, [shores.house], height, [0, 0], [lo[0], shores.level - 3, lo[2]], box3, lite ? 2 : 1.2);
  for (const o of shores.meshes) {
    for (const k in o.geometry.attributes) o.geometry.attributes[k].onUpload(free);
    S.add(o);
  }
  for (const [x, z, y] of shores.solid) mark(x, z, y);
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
    shores.step(cam.position, px);
    const fresh = plant(cam.position, fov);
    light(t[0], t[1], t[2], d, fresh);
    detail?.update();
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
    detail,
    R,
    S,
    height,
    hasBorder: !!sizes['frontera.json'],
    ground: height,
    roof,
    seen,
    cam,
    shot,
    resize,
    T,
    get busy() {
      return plant.busy || !!detail?.pending;
    },
    time: t => (U.uT.value = t),
  };
}
