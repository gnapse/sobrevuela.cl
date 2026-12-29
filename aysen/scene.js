import { mapSizes, startMap } from '../portada/mapas.js';
import { background, woodFile } from '../portada/progreso.js';
import { woodMap } from '../portada/arboleda.js';
import { vegetation } from '../portada/vegetacion.js';
import { rainforest } from '../portada/templado.js';
import { shore } from './puente.js';
import * as T from 'three';
import { sunShadow } from '../portada/sombra.js';
import { unpack } from '../portada/unpack.js';
import { createWoods } from './bosque.js';
import { createTowns } from '../portada/casas.js';
import { marble } from './marmol.js';
const D = 'data/web/',
  LV = ['point', 'mid', 'far'],
  IN = { mid: ['point'], far: ['mid'] };
// lite: for phones, which have far less graphics memory. Images at half size, half the points of the ground, a smaller shadow map
export async function createScene(canvas, W, H, progress = () => {}, { lite = false } = {}) {
  const tasks = [],
    sizes = await mapSizes(D),
    woodsName = woodFile(sizes);
  const forest = vegetation ? rainforest : null;
  const sfx = lite ? '-m' : '',
    IMG = Object.fromEntries(LV.map(n => [n, n + sfx])),
    files = [
      ...['terrain', 'marble'].map(n => n + sfx + '.bin'),
      woodsName,
      'banks.png',
      'houses.bin',
      ...Object.values(IMG).map(n => n + '.avif'),
    ],
    // This page shows the download percentage until town construction.
    get = await startMap(D, files, value => progress(value / 0.6), sizes);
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
  const sun = new T.Vector3(0.6, 0.68, 0.42).normalize();
  const SH = lite ? 2048 : 4096,
    L = new T.DirectionalLight(new T.Color(1, 0.93, 0.82), 4.3);
  const sc = L.shadow.camera;
  // The reflection camera only sees layer 1. Its shadow pass must also
  // include the terrain on layer 0, since both cameras share the map.
  sc.layers.enable(1);
  sc.near = 100;
  sc.far = 60000;
  sunShadow(R, L, SH);
  S.add(L, L.target, new T.HemisphereLight(new T.Color(0.52, 0.69, 1), new T.Color(0.3, 0.32, 0.27), 1.25));
  // The shadow map covers more ground when the camera is far away, and moves in steps
  let half = 0;
  const lit = new T.Vector3(1e9, 0, 0);
  const light = (x, y, z, d, force) => {
    const h = 2 ** (Math.round(Math.log2(Math.min(15000, Math.max(55, d * 0.95))) * 1.5) / 1.5);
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
 vec3 haze(vec3 c,vec3 p,float s){vec3 v=p-cameraPosition;float ds=length(v);vec3 rd=v/ds;float hh=(p.y+cameraPosition.y)*.5;float f=1.-exp(-ds*(3.0e-6+8.5e-6*exp(-max(hh,0.)/900.)));f=max(f,smoothstep(105000.,150000.,ds));return grade(mix(c,${HZ},f),mix(1.,uSat,s));}`;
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

  // Broken rock, 15 m that repeat: r 0 in the joints and 1 on the blocks, gb: slope, a: a tone for each block
  const stone = (() => {
    const n = 512,
      c = 38,
      rnd = (i, j, s) => {
        const v = Math.sin((((i % c) + c) % c) * 127.1 + (((j % c) + c) % c) * 311.7 + s * 74.7) * 43758.5453;
        return v - Math.floor(v);
      },
      h = new Float32Array(n * n),
      d = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        // Bent, so that no two joints are alike
        const w = (2 * Math.PI) / n,
          u = (x / n) * c + 0.5 * Math.sin(3 * w * x + 5 * w * y) + 0.22 * Math.sin(9 * w * y - 4 * w * x + 1),
          v = (y / n) * c + 0.5 * Math.sin(4 * w * x - 3 * w * y + 2) + 0.22 * Math.sin(8 * w * x + 6 * w * y),
          I = Math.floor(u),
          J = Math.floor(v);
        let a = 9,
          b = 9,
          k;
        for (let j = J - 1; j <= J + 1; j++)
          for (let i = I - 1; i <= I + 1; i++) {
            const p = u - i - 0.08 - 0.84 * rnd(i, j, 1),
              q = v - j - 0.08 - 0.84 * rnd(i, j, 2),
              e = Math.hypot(p, q) * (0.55 + 0.9 * rnd(i, j, 6));
            if (e < a) {
              b = a;
              a = e;
              k = [i, j, p, q];
            } else if (e < b) b = e;
          }
        const t = Math.min(1, (b - a) / (0.12 + 0.35 * rnd(k[0] + 3, k[1], 8))),
          s = t * t * (3 - 2 * t),
          [i, j, p, q] = k;
        // Each block has its own height and leans its own way
        h[y * n + x] = s * 0.45 + 0.5 * rnd(i, j, 3) + (rnd(i, j, 4) - 0.5) * p * 1.5 + (rnd(i, j, 5) - 0.5) * q * 1.5;
        d[(y * n + x) * 4] = s * 255;
        d[(y * n + x) * 4 + 3] = rnd(i, j, 7) * 255;
      }
    const at = (x, y) => h[(y & 511) * n + (x & 511)],
      by = v => 128 + Math.max(-127, Math.min(127, v * 420));
    for (let y = 0, i = 0; y < n; y++)
      for (let x = 0; x < n; x++, i += 4) {
        d[i + 1] = by(at(x + 1, y) - at(x - 1, y));
        d[i + 2] = by(at(x, y + 1) - at(x, y - 1));
      }
    const t = new T.DataTexture(d, n, n);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.magFilter = T.LinearFilter;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = Math.min(4, aniso);
    t.needsUpdate = true;
    return t;
  })();

  const banks = tex('banks', false, get('banks.png'));
  const maps = Promise.all(Object.values(IMG).map(n => tex(n, true))),
    pack = n => get(n + '.bin').then(unpack),
    later = [get(woodsName).then(blob => woodMap(blob, tasks)), pack('houses')],
    [terrain, rock] = await Promise.all(['terrain', 'marble'].map(n => pack(n + sfx))),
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
    return !!g && x > g.x0 + m && x < g.x0 + g.w - m && z > g.z0 + m && z < g.z0 + g.h - m;
  };
  // Ease the rim of the detailed point into the actual triangles of the
  // surrounding DEM. End just underneath them to avoid a flickering seam.
  {
    const g = G.point,
      m = G.mid,
      a = Z.mid;
    for (let r = 0; r < g.rows; r++)
      for (let c = 0; c < g.cols; c++) {
        const edge = Math.min(c, r, g.cols - 1 - c, g.rows - 1 - r) * g.step;
        if (edge >= 2 * m.step) continue;
        const x = (g.x0 + c * g.step - m.x0) / m.step,
          z = (g.z0 + r * g.step - m.z0) / m.step,
          u = x - Math.floor(x),
          v = z - Math.floor(z),
          i = Math.floor(z) * m.cols + Math.floor(x),
          y =
            u + v <= 1
              ? a[i] * (1 - u - v) + a[i + 1] * u + a[i + m.cols] * v
              : a[i + m.cols + 1] * (u + v - 1) + a[i + 1] * (1 - v) + a[i + m.cols] * (1 - u),
          j = r * g.cols + c;
        Z.point[j] += (y - 1 - Z.point[j]) * (1 - T.MathUtils.smoothstep(edge, 0, 2 * m.step));
      }
  }
  const height = (x, z) => {
    for (const k of LV)
      if (inside(k, x, z)) {
        const g = G[k];
        return lin(Z[k], g.cols, g.rows, (x - g.x0) / g.step, (z - g.z0) / g.step);
      }
    return 0;
  };
  const im = Object.fromEntries((await maps).map((t, i) => [Object.keys(IMG)[i], t]));
  // --- Ground. Detail below the 10 m of the images is made in the shader: stones along the shore, crowns in the forest, furrows of wind in the snow
  const box = k => new T.Vector4(G[k].x0, G[k].z0, G[k].w, G[k].h);
  const mirror = new T.WebGLRenderTarget(lite ? 384 : 768, lite ? 256 : 512),
    reflection = cam.clone();
  const GF = `uniform sampler2D uBanks,uMirror;uniform vec2 uScreen;uniform float uReflect;
uniform sampler2D uMid,uFar;uniform vec4 uMb,uFb;varying vec3 vTN;float nz(vec2 p){return texture2D(uN,p).r;}
#ifdef POINT
uniform sampler2D uNear,uStone;uniform vec4 uNb;
// Broken rock on any slope, from three sides. xyz: slope, w: joints and tone
vec4 stone(vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;vec4 A=texture2D(uStone,p.xz/15.),B=texture2D(uStone,p.zy/vec2(15.,26.)+.31),C=texture2D(uStone,p.xy/vec2(15.,26.)+.67);vec3 a=vec3(A.g-.5,0.,A.b-.5)*w.y+vec3(0.,B.b-.5,B.g-.5)*w.x+vec3(C.g-.5,C.b-.5,0.)*w.z;return vec4(a,(.58+.42*A.r)*(.6+.62*A.a)*w.y+(.58+.42*B.r)*(.6+.62*B.a)*w.x+(.58+.42*C.r)*(.6+.62*C.a)*w.z);}
#endif
float edge(vec2 u,vec4 b,float a,float c){vec2 e=min(u,1.-u)*b.zw;return smoothstep(a,c,min(e.x,e.y));}
float wa=0.,rk=0.,veg=0.,sn=0.,own=0.,stk=0.;vec3 stn=vec3(0.);
`;
  const GC = `vec3 tn=normalize(vTN);float dc=length(vW-cameraPosition),sl=1.-tn.y;
vec2 fu=(vW.xz-uFb.xy)/uFb.zw,mu=(vW.xz-uMb.xy)/uMb.zw;vec4 gt=texture2D(uFar,fu);
#ifndef FAR
gt=mix(gt,texture2D(uMid,mu),edge(mu,uMb,60.,2500.));
#endif
#ifdef POINT
{vec2 nu=(vW.xz-uNb.xy)/uNb.zw;own=edge(nu,uNb,4.,75.)*(1.-smoothstep(90.,255.,length(vW.xz-vec2(-13520.,-23.))))*(1.-smoothstep(340.,1260.,dc));vec4 q=texture2D(uNear,nu);stk=smoothstep(.85,.97,q.a)*own;gt=mix(gt,q,own);
float nearRock=min(length(vW.xz-vec2(-13557.,-14.)),length((vW.xz-vec2(-13487.,-34.))*vec2(.55,.72)));
nearRock=min(nearRock,length(vW.xz-vec2(-13532.,-26.)));
gt.rgb*=mix(vec3(1.),vec3(.92,.75,.88)*(.29+.71*smoothstep(5.,22.,nearRock)),own*(1.-smoothstep(206.,206.8,vW.y)));}
#endif
vec3 gc=gt.rgb;wa=smoothstep(.40,.60,(1.-gt.a)*2.);
#ifdef POINT
wa*=1.-smoothstep(206.1,206.9,vW.y)*edge((vW.xz-uNb.xy)/uNb.zw,uNb,5.,105.);
#endif
#ifdef MID
if(dc<8500.){
 const vec2 centers[6]=vec2[6](vec2(-17040.,-4100.),vec2(56000.,-10600.),vec2(4680.,-10280.),vec2(-27475.,20306.),vec2(-9500.,-7350.),vec2(-19965.,20451.));
 for(int i=0;i<6;i++){
  vec2 a=(vW.xz-centers[i])/2048.;
  float m=max(abs(a.x),abs(a.y));
  if(m>=.499)continue;
  float strength=(1.-smoothstep(.41,.49,m))*(1.-smoothstep(5100.,8500.,dc));
  vec2 uv=(a+.5+vec2(i%3,i/3))/vec2(3.,2.);
  vec3 detail=texture2D(uBanks,uv).rgb;
  float lake=smoothstep(.35,.65,detail.g);
  gt.rgb=mix(gt.rgb,vec3(.008,.061,.09),lake*strength*(1.-wa));
  wa=mix(wa,lake,strength);
  gc=mix(gc,vec3(.175,.15,.115),strength*(1.-detail.b)*.75);
  gc=mix(gc,vec3(.125,.112,.101),strength*smoothstep(.04,.88,detail.r));
 }
}
#endif
float land=1.-wa,lum=dot(gc,vec3(.3,.6,.1)),nf=1.-smoothstep(1500.,10000.,dc),nr=1.-smoothstep(600.,4500.,dc);
sn=smoothstep(.20,.42,lum)*smoothstep(.16,.05,abs(gc.r-gc.b))*land;
veg=smoothstep(.002,.012,gc.g-max(gc.r,gc.b*1.05))*(1.-sn)*land*(1.-smoothstep(1300.,1550.,vW.y));
// Two turned copies of the noise, so that no weave shows
vec2 ra=mat2(.829,.559,-.559,.829)*vW.xz,rb=mat2(.292,-.956,.956,.292)*vW.xz;
float n1=nz(ra/67.)-.5,n2=nz(rb/17.3+.3)-.5,n3=nz(ra/31.)-.5,n4=nz(rb/12.7)-.5,n0=nz(rb/330.)-.5,gr=texture2D(uN,ra/43.).a-.5;
// The forest as the image sees it from above is dark: from the side, the crowns are in the sun
float dk=1.-smoothstep(.045,.075,gc.g);float crw=nz(ra/43.)*.55+nz(rb/19.)*.45;
vec3 fo=gc*vec3(1.12,1.,.82)*mix(1.35,1.05,smoothstep(.04,.075,gc.g))*(1.+(crw-.5)*1.5*nf)*(1.+n0*.3);
${forest?.ground ?? ''}
float g1=n1,g2=n2;

vec3 la=gc*(1.+(g1*.35+g2*.42+n2*.22)*nf+(n3*.3+n4*.34+gr*.2*(1.-smoothstep(60.,420.,dc)))*nr);
vec3 dry=mix(la,fo,veg);dry=mix(dry,vec3(dot(dry,vec3(.4,.45,.15)))*vec3(1.06,1.,.95),.6*smoothstep(1250.,1600.,vW.y));
// Snow and ice: white, a little blue in the hollows
float w1=nz(vec2(ra.x/210.,ra.y/54.))-.5,w2=nz(rb/24.)-.5;
vec3 ic=mix(vec3(.80,.85,.92),gc*vec3(.96,1.,1.04),.6)*(1.+(w1*.16+w2*.10+g1*.12+g2*.08)*nf);
gc=mix(dry,ic,sn);
#ifdef POINT
gc=mix(gc,gt.rgb*(1.+(n4*.16+gr*.1)*nr),own);
// Rock: joints and blocks of half a metre. The walls are darker than the tops, and wet near the water
{float wall=smoothstep(.22,.6,sl)*own,hi=smoothstep(210.,229.,vW.y),big=nz(vec2((vW.x+vW.z)/23.,vW.y/31.));stk=max(stk,wall*(1.-hi*.7));
float rough=.35+.65*smoothstep(.35,.62,nz(rb/29.));vec4 q=stone(vW+(nz(ra/5.3)-.5)*.5,tn);
// Big blocks, two metres each
if(own>.5){vec4 e=stone(vW/3.9+3.,tn);q.xyz+=e.xyz*.8*wall;q.w*=mix(1.,.35+.85*e.w,.35+.45*wall);}
#ifndef LITE
// Close by, smaller chips on the blocks
{float k=1.-smoothstep(60.,220.,dc);if(k*stk>.02){vec4 e=stone(vW.zyx*2.6+7.,tn.zyx);q.xyz+=e.zyx*k*.55;q.w*=mix(1.,.45+.75*e.w,k*.7);}}
#endif
stn=q.xyz*rough;q.w=mix(.8,q.w,rough);gc=mix(gc,vec3(.106,.104,.1)*(.45+1.1*big)*mix(vec3(1.),vec3(.75,1.,.5),hi*.8),wall*mix(.9,.6,hi));
gc*=mix(1.,(.12+1.12*q.w)*(.78+.44*nz(rb/3.1)),stk);}
gc*=mix(1.,.64+.58*n0+.85*n3,own*land);
sn*=1.-own;veg*=1.-own;
#endif
rk=(1.-sn)*(1.-veg)*land;
diffuseColor.rgb=gc*1.1;`;
  const GN = `{float k1=1.-smoothstep(3000.,14000.,dc),k2=1.-smoothstep(300.,2000.,dc);
vec2 a=((texture2D(uN,ra/67.).gb-.5)*.30*k1+(texture2D(uN,rb/19.).gb-.5)*.38*k2)*rk*(1.-own*.8);
a+=((texture2D(uN,ra/43.).gb-.5)*1.1+(texture2D(uN,rb/19.).gb-.5)*.9)*veg*k1;
a+=((texture2D(uN,vec2(ra.x/210.,ra.y/54.)).gb-.5)*.26+(texture2D(uN,rb/24.).gb-.5)*.16)*sn*k1;
vec3 n=normalize(tn-vec3(a.x,0.,a.y));

n=normalize(n+vec3(texture2D(uN,ra/4.9+n4).g-.5,0.,texture2D(uN,rb/6.3).b-.5)*(.5*rk*(1.-own)+.5*own*(1.-stk))*(1.-smoothstep(150.,700.,dc)));
#ifdef POINT
n=normalize(n-stn*stk*1.9*(1.-smoothstep(200.,900.,dc)*.6));
#endif
n=normalize(mix(n,vec3(0.,1.,0.),wa));normal=normalize((viewMatrix*vec4(n,0.)).xyz);}`;
  // Water: the sky on small waves over the colour of the water, and the light of the sun
  const GE = `if(wa>.01){vec3 V=cameraPosition-vW;float ds=length(V);V/=ds;vec2 p=vW.xz;float t=uT,f0=1.-smoothstep(200.,1500.,ds),f1=1.-smoothstep(1500.,12000.,ds);
vec2 q=(texture2D(uN,p/9.+vec2(t*.05,t*.03)).gb-.502)*.26*f0+(texture2D(uN,p/47.+vec2(t*.018,-t*.012)).gb-.502)*.20*f1+(texture2D(uN,p/330.+vec2(t*.0035,t*.002)).gb-.502)*.10+(texture2D(uN,p/2100.+vec2(t*.0008,0.)).gb-.502)*.03;
vec3 N=normalize(vec3(-q.x,1.,-q.y));float nv=max(dot(N,V),.02),F=.02+.98*pow(1.-nv,5.);F=min(F,mix(.55,.34,smoothstep(300.,6000.,ds)));vec3 r=reflect(-V,N);r.y=abs(r.y)+.08*smoothstep(300.,3000.,ds);r=normalize(r);vec3 h=normalize(V+uSun);float sh=mix(600.,90.,smoothstep(300.,9000.,ds)),gl=pow(max(dot(N,h),0.),sh)*sh*.004;
vec3 wc=gt.rgb*1.35*(1.-.4*pow(1.-nv,3.))*(1.+.08*(nz(p/vec2(1900.,700.))-.5))+skyc(r)*F*.6+vec3(1.,.93,.8)*min(gl,2.)*(.10+F*1.6);
#ifdef POINT
if(uReflect>0. && own>0.){
vec2 uv=gl_FragCoord.xy/uScreen;
uv.y=1.-uv.y;
vec4 mi=texture2D(uMirror,uv+q*vec2(.22,.55));
float mask=uReflect*own*smoothstep(205.,205.95,vW.y);
wc=mix(wc,mi.rgb*.77+vec3(.003,.035,.05),mask*mi.a*(.42+F*.8));
}
#endif
outgoingLight=mix(outgoingLight,wc,wa);}`;
  const ex = {
      uBanks: { value: await banks },
      uMirror: { value: mirror.texture },
      uReflect: { value: 0 },
      uScreen: { value: new T.Vector2(W, H) },
      uMid: { value: im.mid },
      uFar: { value: im.far },
      uMb: { value: box('mid') },
      uFb: { value: box('far') },
      uStone: { value: stone },
    },
    mat = k => {
      const m = new T.MeshLambertMaterial();

      m.defines = { [k.toUpperCase()]: 1, ...(lite && { LITE: 1 }) };
      return patch(
        m,
        {
          v: 'varying vec3 vTN;',
          vm: 'vTN=normal;',
          f: GF,
          col: GC,
          nor: GN,
          em: GE,
        },
        { ...ex, ...(k === 'point' && { uNear: { value: im[k] }, uNb: { value: box(k) } }) },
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
      // At the edge of the 1 m mesh the adjoining tile can step down by
      // a full 30 or 60 m cell. Extend only its outside skirt that far.
      if (d && g === G.point && !inside('point', x, z)) d = G.mid.step * 3;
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
      skip = up && ((x, z) => up.some(u => inside(u, x, z, g.step * (u === 'point' ? 1.25 : 0.6))));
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
  const [wood, house] = await Promise.all(later),
    tools = { S, T, patch, height, lite, free, inside, G, U, noise, SKY },
    islands = marble(tools, rock),
    plant = createWoods(tools, wood, ex, forest),
    towns = createTowns(tools, house);
  shore(tools);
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
    cam.near = Math.min(300, Math.max(1.0, Math.min(alt, d) * 0.12));
    cam.updateProjectionMatrix();
    cam.lookAt(...t);
    cam.updateMatrixWorld();
    sky.position.copy(cam.position);
    // Points about two pixels apart on the screen are enough
    const px = (2 * Math.tan((fov * Math.PI) / 360)) / R.domElement.height;
    const range = Math.hypot(p[0] + 13520, p[2] + 23, p[1] - 206);
    for (const o of tiles) {
      const e = (o.s * (lite ? 0.6 : 1)) / (Math.max(1, o.c.distanceTo(cam.position) - o.r) * px);
      o.m.geometry =
        o.G4[range < 225 && o.s >= 30 && o.s < 400 && e > 2.2 ? 1 : e > 2.2 ? 0 : e > 1.1 ? 1 : e > 0.55 ? 2 : 3];
    }
    const fresh = [plant(cam.position, fov), towns(cam.position, px)].some(Boolean);
    islands.visible = range < 6500;
    ex.uReflect.value = Math.max(0, Math.min(1, (240 - range) / 85));
    // A direct link to the marble caves can need the shadow texture on the first reflection.
    light(t[0], t[1], t[2], d, fresh);
    if (ex.uReflect.value) {
      reflection.copy(cam);
      reflection.layers.set(1);
      for (const l of S.children) if (l.isLight) l.layers.enable(1);
      reflection.position.y = 412 - p[1];
      reflection.lookAt(t[0], 412 - t[1], t[2]);
      R.setClearAlpha(0);
      R.setRenderTarget(mirror);
      R.render(S, reflection);
      R.setRenderTarget(null);
      R.setClearAlpha(1);
    }
    R.render(S, cam);
  };
  const resize = (w, h) => {
    R.setSize(w, h, false);
    cam.aspect = w / h;
    ex.uScreen.value.set(w, h);
  };
  const roof = (x, z, fall) =>
    Math.abs(z - 20306) < 105 && Math.abs(x + 27475 - (z - 20306) * 0.088) < 6 ? 225 : islands.roof(x, z, fall);
  const seen = (x, y, z) => {
    const p = cam.position,
      d = Math.hypot(x - p.x, z - p.z),
      e = Math.max(0.9, 1 - 300 / d);
    if (Math.hypot(p.x + 13520, p.z + 23) < 500)
      for (let s = 4; s < Math.min(d * 0.95, 500); s += 4) {
        const t = s / d;
        if (roof(p.x + (x - p.x) * t, p.z + (z - p.z) * t, 1e3) > p.y + (y - p.y) * t) return false;
      }
    for (let i = 1; i <= 160; i++) {
      const t = e * (i / 160) ** 1.4;
      if (height(p.x + (x - p.x) * t, p.z + (z - p.z) * t) > p.y + (y - p.y) * t - d * d * 6.7e-8 * t * (1 - t))
        return false;
    }
    return true;
  };
  return {
    background: background(tasks, lite, cam, R),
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
