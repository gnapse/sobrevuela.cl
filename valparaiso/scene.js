import { treeJobs } from '../portada/arboleda.js';
import { vegetation, openCrown, leaves, mediterranean } from '../portada/vegetacion.js';
// Valparaíso and Viña del Mar scene, a prototype. Metres from a point in the bay: x east, y altitude above sea level, z south.
import { stages } from '../portada/etapas.js';
import { mapSizes, startMap } from '../portada/mapas.js';
import * as T from 'three';
import { sunShadow } from '../portada/sombra.js';
import { unpack } from '../portada/unpackraw.js';
import { cutEstero, onEstero } from './marga.js';
import { banks } from './gervasoni.js';
import { collectHouse, district } from './barrios.js';
import { pieces } from './pieces.js';
const D = 'data/web/';
// Grids of heights: the two samples at 4 m, the bay at 8 m, and the horizon with the Andes. IN: which ones cut a hole in each
const LV = ['val', 'vin', 'bay', 'far'],
  IN = { bay: ['val', 'vin'], far: ['bay'] };
// lite: for phones, which have far less graphics memory. Images at half size, half the points of the ground, fewer trees, no small sheds, a smaller shadow map
export async function createScene(canvas, W, H, progress = () => {}, { lite = false, staged = true } = {}) {
  const sizes = await mapSizes(D);
  const firstFile = lite ? 'stages/first-m.bin' : 'stages/first.bin';
  staged &&= !!sizes[firstFile];
  const treeFile = staged && sizes['stages/trees.bin'] ? 'stages/trees.bin' : 'trees.bin';
  const buildingFile = staged ? firstFile : 'buildings.bin';
  const suffix = k => ((staged && ['bay', 'bay-r', 'far'].includes(k)) || lite ? '-m' : '');
  const later = async name => {
    const response = await fetch(D + name);
    if (!response.ok) throw Error(name + ': ' + response.status);
    return response.blob();
  };
  const sfx = lite ? '-m' : '',
    files = [
      'terrain' + sfx + '.bin',
      buildingFile,
      treeFile,
      'rocks.bin',
      'coast.avif',
      'pieces.json',
      ...['bay', 'val', 'vin', 'far', 'bay-r', 'val-r', 'vin-r'].map(n => n + suffix(n) + '.avif'),
    ],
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
  R.toneMappingExposure = 0.92;
  const S = new T.Scene(),
    cam = new T.PerspectiveCamera(30, W / H, 20, 300000);
  const sun = new T.Vector3(),
    aim = (a, e) => {
      a *= Math.PI / 180;
      e *= Math.PI / 180;
      sun.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).normalize();
    };
  aim(338, 42);
  const SH = lite ? 2048 : 8192,
    L = new T.DirectionalLight(new T.Color(1, 0.9, 0.76), 4.7);
  const sc = L.shadow.camera;
  sc.near = 100;
  sc.far = 20000;
  sunShadow(R, L, SH);
  S.add(L, L.target, new T.HemisphereLight(new T.Color(0.5, 0.68, 1), new T.Color(0.32, 0.31, 0.29), 1.25));
  // The shadow map covers more ground when the camera is far away, and moves in steps
  let half = 0;
  const lit = new T.Vector3(1e9, 0, 0);
  const light = (x, y, z, d, force) => {
    const h = 2 ** (Math.round(Math.log2(Math.min(14000, Math.max(420, d * 0.95))) * 1.5) / 1.5);
    if (!force && h === half && Math.hypot(x - lit.x, z - lit.z) < half * 0.2) return;
    half = h;
    sc.left = sc.bottom = -h;
    sc.right = sc.top = h;
    sc.updateProjectionMatrix();
    const tx = (2 * h) / SH;
    L.shadow.normalBias = tx * 1.8;
    L.shadow.bias = (-tx * 2) / 20000 - 0.000004;
    lit.set(x, y, z);
    L.target.position.copy(lit);
    L.position.copy(lit).addScaledVector(sun, 9000);
    R.shadowMap.needsUpdate = true;
  };
  const U = { uSun: { value: sun }, uSat: { value: 1.1 }, uT: { value: 0 } };
  const SKY = `vec3 skyc(vec3 r){float h=max(r.y,0.);vec3 c=mix(vec3(.55,.70,.90),vec3(.05,.17,.48),1.-exp(-h*5.));c=mix(c,vec3(.95,.82,.68),.10*exp(-h*13.));
 float s=pow(max(dot(normalize(r.xz+1e-5),normalize(uSun.xz)),0.),3.);c=mix(c,vec3(1.25,1.08,.86),.30*s*exp(-h*5.));float d=max(dot(r,uSun),0.);return c+vec3(1.6,1.25,.85)*pow(d,60.)*.5;}
 vec3 grade(vec3 c,float s){float l=dot(c,vec3(.25,.62,.13));return max(mix(vec3(l),c,s),0.);}
 vec3 haze(vec3 c,vec3 p,float s){vec3 v=p-cameraPosition;float ds=length(v);vec3 rd=v/ds;float hh=(p.y+cameraPosition.y)*.5;float f=1.-exp(-ds*(2.6e-6+1.15e-5*exp(-max(hh,0.)/900.)));f=max(f,smoothstep(170000.,225000.,ds));vec3 hz=mix(vec3(.45,.60,.82),vec3(.95,.82,.66),.06+.40*pow(max(dot(rd,uSun),0.),4.));return grade(mix(c,hz,f),mix(1.,uSat,s));}`;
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
  const tex = async (n, srgb, format = T.RGBAFormat, read = get) => {
    const im = await createImageBitmap(await read(n + '.avif'), {
        imageOrientation: 'none',
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      }),
      t = new T.Texture(im);
    t.format = format;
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
    plan = get(buildingFile).then(unpack),
    wood = get(treeFile).then(unpack),
    stones = get('rocks.bin').then(unpack),
    maps = Promise.all([
      ...['bay', 'val', 'vin', 'far'].map(k => tex(k + suffix(k), true)),
      ...['bay-r', 'val-r', 'vin-r'].map(k => tex(k + suffix(k), false, T.RGFormat)),
      tex('coast', false, T.RedFormat),
    ]);
  const { head: G, r } = await terrain,
    Z = {};
  for (const k of LV) {
    const g = G[k];
    g.w = (g.cols - 1) * g.step;
    g.h = (g.rows - 1) * g.step;
    Z[k] = r.grid(g.rows, g.cols, g.unit);
    if (g.base) for (let i = 0; i < Z[k].length; i++) Z[k][i] += g.base;
    // The DEM includes part of the roof of the naval headquarters.
    if (k === 'val') {
      for (let i = 0; i < g.rows; i++) {
        const z = g.z0 + i * g.step - 1168.51;
        if (Math.abs(z) > 70) continue;
        for (let j = 0; j < g.cols; j++) {
          const x = g.x0 + j * g.step + 3569.47;
          const u = -0.479 * x - 0.878 * z,
            v = 0.878 * x - 0.479 * z;
          const blend = Math.min(1, (46 - Math.abs(u)) / 10, (v + 18) / 15, (55 - v) / 20);
          const q = i * g.cols + j;
          if (blend > 0) Z[k][q] += blend * (6 - Z[k][q]);
        }
      }
    }
    if (k === 'vin' || k === 'bay') cutEstero(g, Z[k]);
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
  const [bay, val, vin, far, bayR, valR, vinR, coast] = await maps;
  // --- Ground: the satellite image without its houses, and the streets drawn from their lines
  const box = k => new T.Vector4(G[k].x0, G[k].z0, G[k].w, G[k].h);
  const GF = `uniform sampler2D uBay,uFar,uRoad,uIn,uInR,uCoast;uniform vec4 uBb,uFb,uIb;varying vec3 vTN;float nz(vec2 p){return texture2D(uN,p).r;}
float edge(vec2 u,vec4 b,float a,float c){vec2 e=min(u,1.-u)*b.zw;return smoothstep(a,c,min(e.x,e.y));}`;
  const GC = `vec3 tn=normalize(vTN);float dc=length(vW-cameraPosition),sl=1.-tn.y;
vec2 fu=(vW.xz-uFb.xy)/uFb.zw,bu=(vW.xz-uBb.xy)/uBb.zw;vec3 gc=texture2D(uFar,fu).rgb;
#ifndef FAR
gc=mix(gc,texture2D(uBay,bu).rgb,edge(bu,uBb,20.,400.));vec2 rw=texture2D(uRoad,bu).rg;
#ifdef INSET
{vec2 iu=(vW.xz-uIb.xy)/uIb.zw;float k=edge(iu,uIb,4.,40.);gc=mix(gc,texture2D(uIn,iu).rgb,k);rw=mix(rw,texture2D(uInR,iu).rg,k);}
#endif
rw=rw*14.-6.;
float n1=nz(vW.xz/67.)-.5,nf=1.-smoothstep(800.,5000.,dc),nr=1.-smoothstep(200.,1500.,dc);
gc*=1.+n1*.16*nf+((nz(vW.xz/13.7+.7)-.5)*.42+(texture2D(uN,vW.zx/60.).a-.5)*.14)*nr;
// Bare earth and weeds between the houses
gc=mix(gc,mix(vec3(.17,.125,.085),vec3(.062,.078,.030),smoothstep(.34,.70,nz(vW.xz/31.+.2)*.6+nz(vW.zx/9.)*.4)),.35*nr*smoothstep(1.,4.,rw.y));
float cd=(texture2D(uCoast,bu).r*255.-128.);
// Slopes too steep to build on: earth, stone walls and bushes
float stp=smoothstep(.09,.26,sl)*nf*mix(.35,1.,smoothstep(18.,45.,cd));gc=mix(gc,mix(vec3(.120,.092,.066),vec3(.040,.056,.021),smoothstep(.34,.66,nz(vW.xz/47.+vW.y/90.)*.45+nz(vW.zx/14.)*.35+nz(vW.xz/4.3)*.2)),stp*.8);
float px=max(length(dFdx(vW.xz)),length(dFdy(vW.xz)));vec2 sw=max(vec2(.3),min(fwidth(rw)*.8,vec2(5.))+px*.12);vec2 on=clamp(.5-rw/sw,0.,1.);
float wear=.86+.28*nz(vW.xz/23.)+.10*(texture2D(uN,vW.xz/41.).a-.5)*nr;
gc=mix(gc,vec3(.25,.235,.21)*wear*(1.-.35*stp),on.y*.9);
gc=mix(gc,mix(vec3(.165,.160,.152),vec3(.078,.077,.080),smoothstep(-2.6,-4.2,rw.x))*wear,on.x);
// Wet sand and rock at the shore
float port=step(vW.x,-900.)*step(-420.,vW.z);gc*=mix(mix(.62,.85,port),1.,smoothstep(1.,9.,cd+n1*6.));
#endif
diffuseColor.rgb=gc;`;
  const GN = `
#ifndef FAR
{float k1=1.-smoothstep(1000.,6000.,dc),k2=1.-smoothstep(150.,900.,dc);vec2 a=((texture2D(uN,vW.xz/67.).gb-.5)*.16*k1+(texture2D(uN,vW.xz/11.).gb-.5)*.22*k2)*(1.-on.y);vec3 n=normalize(tn-vec3(a.x,0.,a.y));normal=normalize((viewMatrix*vec4(n,0.)).xyz);}
#endif
`;
  const ex = {
      uBay: { value: bay },
      uFar: { value: far },
      uRoad: { value: bayR },
      uCoast: { value: coast },
      uBb: { value: box('bay') },
      uFb: { value: box('far') },
    },
    mat = k => {
      const m = new T.MeshLambertMaterial(),
        e = { ...ex };
      m.defines = k == 'far' ? { FAR: 1 } : {};
      if (k == 'val' || k == 'vin') {
        m.defines.INSET = 1;
        e.uIn = { value: k == 'val' ? val : vin };
        e.uInR = { value: k == 'val' ? valR : vinR };
        e.uIb = { value: box(k) };
      }
      return patch(m, { v: 'varying vec3 vTN;', vm: 'vTN=normal;', f: GF, col: GC, nor: GN }, e);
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
      drop = s * (s > 50 ? 1 : 1.5);
    const put = (i, c, r, d) => {
      const x = g.x0 + Math.min(g.cols - 1, c0 + c) * s,
        z = g.z0 + Math.min(g.rows - 1, r0 + r) * s;
      P[i * 3] = x;
      P[i * 3 + 1] = h(c0 + c, r0 + r) - d - (skip && skip(x, z) ? 60 : 0);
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
      deep = k == 'far' ? -39 : -4.9,
      h = (c, r) => a[Math.min(g.rows - 1, Math.max(0, r)) * g.cols + Math.min(g.cols - 1, Math.max(0, c))],
      up = IN[k],
      skip = up && ((x, z) => up.some(u => inside(u, x, z, g.step * 0.6)));
    for (let r = 0; r + 1 < g.rows; r += N)
      for (let c = 0; c + 1 < g.cols; c += N) {
        const x = g.x0 + c * g.step,
          z = g.z0 + r * g.step,
          s = N * g.step;
        if (up?.some(u => inside(u, x, z, g.step) && inside(u, x + s, z + s, g.step))) continue;
        let top = -1e9;
        for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) top = Math.max(top, h(c + j, r + i));
        if (top < deep) continue;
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
    new T.SphereGeometry(280000, 64, 48),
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
  // Looking along the water, 16 samples for each wave are too slow
  const waves = noise.clone();
  waves.anisotropy = 2;
  waves.needsUpdate = true;
  // --- The sea: rings around the camera. The colour comes from the distance to the shore, the light from the sky
  const water = (() => {
    const A = 96,
      Rr = [0];
    for (let r = 12; r < 270000; r *= 1.16) Rr.push(r);
    const P = [],
      I = [];
    for (const r of Rr)
      for (let a = 0; a < A; a++) P.push(Math.cos((a / A) * 2 * Math.PI) * r, 0, Math.sin((a / A) * 2 * Math.PI) * r);
    for (let i = 0; i + 1 < Rr.length; i++)
      for (let a = 0; a < A; a++) {
        const b = (a + 1) % A,
          p = i * A;
        I.push(p + a, p + b, p + A + a, p + b, p + A + b, p + A + a);
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute(
      'normal',
      new T.Float32BufferAttribute(
        P.map((_, i) => +(i % 3 == 1)),
        3,
      ),
    );
    g.setIndex(I);
    const m = patch(
      new T.MeshLambertMaterial(),
      {
        f: `uniform sampler2D uCoast;uniform vec4 uBb;float nz(vec2 p){return texture2D(uN,p).r;}vec3 wN;float foam;`,
        col: `float dc=length(vW-cameraPosition);vec2 bu=(vW.xz-uBb.xy)/uBb.zw;vec2 be=min(bu,1.-bu);float cd=mix(127.,-(texture2D(uCoast,bu).r*255.-128.),step(0.,min(be.x,be.y)));
float big=nz(vW.xz/2300.+uT*.0004);vec3 w=mix(vec3(.008,.034,.052),vec3(.012,.046,.064),big);w=mix(vec3(.026,.070,.068),w,smoothstep(4.,110.,cd+(nz(vW.xz/190.)-.5)*50.));
// Three sizes of waves; the small ones fade with distance
float k1=1.-smoothstep(300.,2600.,dc),k2=1.-smoothstep(2000.,14000.,dc);vec2 d1=vec2(.62,-.78);
vec2 a=(texture2D(uN,vW.xz/173.+d1*uT*.012).gb-.5)*.16*k2+(texture2D(uN,vW.zx/61.-uT*vec2(.017,.011)).gb-.5)*.17*k2+(texture2D(uN,vW.xz/19.+uT*vec2(.03,-.022)).gb-.5)*.22*k1;
wN=normalize(vec3(-a.x,1.,-a.y));
// Surf where the shore is open, nothing inside the port
float open=smoothstep(-1500.,-900.,vW.x)*step(-3000.,vW.z)+smoothstep(-700.,-1500.,vW.z)*step(vW.x,-3300.);open=clamp(open,0.,1.);
// No surf in the estuary.
open*=1.-smoothstep(2630.,2670.,vW.x)*smoothstep(-1160.,-1120.,vW.z)*step(vW.x,4950.);
float ph=cd*.16+uT*.55+nz(vW.xz/83.)*7.,line=pow(.5+.5*sin(ph),5.)*smoothstep(46.,8.,cd);
foam=clamp(smoothstep(9.,1.,cd+(nz(vW.xz/23.+uT*.01)-.5)*9.)+line*smoothstep(.40,.62,nz(vW.xz/37.+uT*.006)),0.,1.)*open*smoothstep(.30,.62,nz(vW.xz/11.-uT*.012)*.6+nz(vW.xz/5.3)*.4+.12);
diffuseColor.rgb=mix(w,vec3(.72,.76,.76),foam*.78);`,
        nor: 'normal=normalize((viewMatrix*vec4(normalize(mix(wN,vec3(0.,1.,0.),.6)),0.)).xyz);',
        em: `{vec3 V=normalize(cameraPosition-vW);float F=.02+.98*pow(1.-max(dot(wN,V),.03),5.);F*=mix(1.,.55,smoothstep(500.,9000.,dc));vec3 r=reflect(-V,wN);r.y=abs(r.y)+.02;r=normalize(r);
float g=pow(max(dot(r,uSun),0.),90.)*.9+pow(max(dot(r,uSun),0.),900.)*5.*k1;outgoingLight=mix(outgoingLight,skyc(r)*vec3(.62,.70,.78),clamp(F,0.,.62)*(1.-foam))+vec3(1.3,1.15,.9)*g*.55*(1.-foam);}`,
        sat: '1.',
      },
      { uCoast: { value: coast }, uBb: { value: box('bay') }, uN: { value: waves } },
    );
    const o = new T.Mesh(g, m);
    o.frustumCulled = false;
    o.receiveShadow = true;
    S.add(o);
    return o;
  })();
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
  // The highest roof in each square of 20 m: the camera stays over it
  const RF = { x0: G.bay.x0, z0: G.bay.z0, w: Math.ceil(G.bay.w / 20), h: Math.ceil(G.bay.h / 20) },
    roof = new Float32Array(RF.w * RF.h);
  const over = (x, z, m = 0) => {
    let y = Math.max(0, height(x, z));
    const j = (x - RF.x0) / 20,
      i = (z - RF.z0) / 20,
      n = 1 + Math.ceil(m / 20);
    for (let b = Math.floor(i) - n; b <= i + n; b++)
      for (let a = Math.floor(j) - n; a <= j + n; a++)
        if (a >= 0 && b >= 0 && a < RF.w && b < RF.h) y = Math.max(y, roof[b * RF.w + a]);
    return y;
  };
  // Only the square of 20 m of that point: where a name stands
  const top = (x, z) => {
    const j = Math.floor((x - RF.x0) / 20),
      i = Math.floor((z - RF.z0) / 20);
    return Math.max(0, height(x, z), j >= 0 && i >= 0 && j < RF.w && i < RF.h ? roof[i * RF.w + j] : 0);
  };
  // How high the camera has to be to stay r metres away from every house: over the city it goes up, over the sea it can fly low
  const clear = (x, z, r) => {
    let y = Math.max(0, height(x, z)) + Math.min(r, 60);
    const j = (x - RF.x0) / 20,
      i = (z - RF.z0) / 20,
      n = Math.ceil(r / 20);
    for (let b = Math.floor(i) - n; b <= i + n; b++)
      for (let a = Math.floor(j) - n; a <= j + n; a++) {
        const top = a >= 0 && b >= 0 && a < RF.w && b < RF.h ? roof[b * RF.w + a] : 0,
          k = r * r - ((a + 0.5 - j) ** 2 + (b + 0.5 - i) ** 2) * 400;
        if (top && k > 0) y = Math.max(y, top + Math.sqrt(k));
      }
    return y;
  };
  const houses = [],
    tasks = [];
  const outlines = ({ head, r }, first) => {
    const BT = head.tiles,
      nb = BT.reduce((a, t) => a + t[0], 0),
      np = BT.reduce((a, t) => a + t[1], 0),
      B = { n: r.raw(nb, 1), z: r.diff(nb, 2), d: r.raw(nb, 2), h: r.raw(nb, 2) };
    for (const k of ['k', 'wr', 'wg', 'wb', 'tr', 'tg', 'tb', 's']) B[k] = Uint8Array.from(r.raw(nb, 1));
    const X = r.diff(np, 2),
      Y = r.diff(np, 2);
    let b0 = 0,
      p0 = 0;
    const jobs = BT.map(([n, p, ox, oz]) => {
      const b = {};
      for (const k in B) b[k] = B[k].slice(b0, b0 + n);
      const j = { id: [ox, oz], b, x: X.slice(p0, p0 + p), z: Y.slice(p0, p0 + p), cut: lite ? 45 : 0 };
      if (first)
        for (let i = 0, q = 0; i < n; i++) {
          collectHouse(houses, j, i, q);
          if (head.rest) {
            q += b.n[i];
            continue;
          }
          const y = (b.z[i] + b.d[i] + b.h[i]) / 20;
          for (let e = q + b.n[i]; q < e; q++) {
            const a = Math.floor((ox + j.x[q] / 20 - RF.x0) / 20) + RF.w * Math.floor((oz + j.z[q] / 20 - RF.z0) / 20);
            if (y > roof[a]) roof[a] = y;
          }
        }
      b0 += n;
      p0 += p;
      return j;
    }).sort((a, b) => b.x.length - a.x.length);
    if (head.rest) {
      const heights = r.raw(roof.length, 2);
      for (let i = 0; i < roof.length; i++) roof[i] = heights[i] / 20;
    }
    return jobs;
  };
  const place = d => {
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
    o.position.set(d.id[0], -2, d.id[1]);
    S.add(o);
  };
  const worker = () => new Worker(new URL('./build.worker.js', import.meta.url), { type: 'module' });
  const build = (w, j) =>
    new Promise((done, fail) => {
      w.onmessage = e => done(e.data);
      w.onerror = e => fail(Error('building worker: ' + e.message));
      w.postMessage(j, [j.x.buffer, j.z.buffer]);
    });
  const buildings = async () => {
    const data = await plan,
      jobs = outlines(data, true);
    const count = jobs.length;
    let built = 0;
    const crew = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
    await Promise.all(
      Array.from({ length: crew }, async () => {
        const w = worker();
        try {
          for (let j; (j = jobs.shift()); ) {
            const d = await build(w, j);
            progress(0.6 + 0.37 * (++built / count), 'Construyendo los edificios…');
            if (d.I.length) place(d);
          }
        } finally {
          w.terminate();
        }
      }),
    );
    for (const [name, x, z] of data.head.rest ?? [])
      tasks.push({
        name,
        x,
        z,
        async prepare() {
          const group = outlines(await unpack(await later(name)), false);
          const w = worker(),
            ops = [];
          try {
            for (const job of group) {
              const d = await build(w, job);
              if (d.I.length) ops.push({ apply: () => place(d) });
            }
            return ops;
          } finally {
            w.terminate();
          }
        },
      });
  };
  // --- Trees: only the squares near the camera are drawn
  const groves = [];
  let makeBanks;
  const trees = async () => {
    const initial = await wood,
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
    const fine = vegetation ? openCrown(T, 1.06) : ball(1),
      rough = ball(0);
    const m = patch(new T.MeshLambertMaterial(), {
        col: 'diffuseColor.rgb*=.62+.75*texture2D(uN,vW.xz/7.+vW.y/9.).r;',
        nor: 'vec3 lq=floor(vW*1.3);vec3 ln=fract(sin(vec3(dot(lq,vec3(12.9,78.2,37.7)),dot(lq,vec3(39.3,11.1,83.1)),dot(lq,vec3(73.1,52.2,9.1))))*43758.5)-.5;normal=normalize(normal+ln*.8*(1.-smoothstep(300.,1200.,length(vW-cameraPosition))));',
      }),
      M = new T.Matrix4(),
      C = new T.Color(),
      v = new T.Vector3();
    makeBanks = () => banks(T, lite ? rough : fine, m, height, lite);
    function plant(k, ox, oz, start, tx, tz, ts) {
      const o = new T.InstancedMesh(rough, m, Math.ceil(k / step)),
        b = new T.Box3();
      let j = 0;
      for (let i = 0; i < k; i += step) {
        const x = ox + tx[i] / 4,
          z = oz + tz[i] / 4,
          s = ((ts[i] / 20) * (lite ? 1.35 : 1)) / 2,
          a = Math.sin((i + start) * 91.7) * 0.5 + 0.5;
        // Keep crowns off the two tracks between Prat and Gervasoni.
        if (
          Math.abs(x + 3270) < 22 &&
          z > 1391 &&
          z < 1434 &&
          Math.abs(0.917 * (x + 3278) - 0.398 * (z - 1392.3)) < 4.6 + s
        )
          continue;
        if (onEstero(x, z) || (Math.abs(x - 3684) < 12 && Math.hypot(x - 3684, z + 2585) < 12)) continue;
        M.makeRotationY(i + start);
        M.scale(v.set(s * (0.9 + a * 0.3), s * (0.85 + 0.35 * Math.sin((i + start) * 17.9)), s * 1.05));
        v.set(x, height(x, z) + s * 0.62, z);
        b.expandByPoint(v);
        M.setPosition(v);
        o.setMatrixAt(j, M);
        o.setColorAt(
          j,
          vegetation
            ? leaves(C, mediterranean, x, z, a)
            : C.setRGB(0.04 + 0.045 * a, 0.068 + 0.04 * a, 0.024 + 0.014 * a),
        );
        j++;
      }
      o.count = j;

      if (!j) return;
      o.boundingSphere = b.getBoundingSphere(new T.Sphere());
      o.boundingSphere.radius += 8;
      o.castShadow = o.receiveShadow = true;
      S.add(o);
      o.balls = [rough, fine];
      groves.push(o);
    }
    for (const job of treeJobs(initial, plant)) job.apply();
    for (const [name, x, z] of initial.head.rest ?? [])
      tasks.push({
        name,
        x,
        z,
        async prepare() {
          return treeJobs(await unpack(await later(name)), plant);
        },
      });
  };
  // --- Rocks of the shore: half under the water
  const reefs = [];
  const rocks = async () => {
    const { head, r } = await stones,
      n = head.tiles.reduce((a, t) => a + t[0], 0),
      tx = r.diff(n, 2),
      tz = r.diff(n, 2),
      ts = r.raw(n, 1),
      g = new T.IcosahedronGeometry(1, 1),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)],
        k = 0.72 + 0.5 * Math.abs(Math.sin(x * 5.3 + y * 2.1 + 1) * Math.cos(z * 4.7 - y * 3.9));
      p.setXYZ(i, x * k, y * k, z * k);
    }
    g.computeVertexNormals();
    const m = patch(new T.MeshLambertMaterial(), {
        // Wet and dark by the water, with white from the birds on top
        col: 'float rn=texture2D(uN,vW.xz/5.+vW.y/4.).r;diffuseColor.rgb*=(.55+.9*rn)*mix(.45,1.,smoothstep(.2,2.2,vW.y+rn));',
        nor: 'normal=normalize(normal+(viewMatrix*vec4((texture2D(uN,vW.xz/3.1+vW.y/2.3).gbr-.5)*1.6,0.)).xyz);',
      }),
      M = new T.Matrix4(),
      Q = new T.Quaternion(),
      E = new T.Euler(),
      C = new T.Color(),
      v = new T.Vector3(),
      w = new T.Vector3();
    let e = 0;
    for (const [k, ox, oz] of head.tiles) {
      const o = new T.InstancedMesh(g, m, k),
        b = new T.Box3();
      for (let i = e; i < e + k; i++) {
        const x = ox + tx[i] / 4,
          z = oz + tz[i] / 4,
          s = ts[i] / 20,
          a = Math.sin(i * 91.7) * 0.5 + 0.5;
        v.set(x, Math.max(height(x, z), -s * 0.22 - 0.1 + a * 0.3), z);
        b.expandByPoint(v);
        M.compose(v, Q.setFromEuler(E.set(a * 0.5, i, a * 0.4)), w.set(s * (0.9 + a * 0.7), s * (0.5 + a * 0.35), s));
        o.setMatrixAt(i - e, M);
        o.setColorAt(i - e, C.setRGB(0.15 + 0.07 * a, 0.125 + 0.055 * a, 0.095 + 0.04 * a));
      }
      e += k;
      o.boundingSphere = b.getBoundingSphere(new T.Sphere());
      o.boundingSphere.radius += 9;
      o.castShadow = o.receiveShadow = true;
      S.add(o);
      reefs.push(o);
    }
  };
  const near = (p, fov) => {
    for (const o of reefs)
      o.visible = o.boundingSphere.center.distanceTo(cam.position) - o.boundingSphere.radius < 6000 * (30 / fov);
    const far = (lite ? 1700 : 3400) * (30 / fov);
    for (const o of groves) {
      const d = (o.boundingSphere.center.distanceTo(cam.position) - o.boundingSphere.radius) / (30 / fov);
      o.visible = d * (30 / fov) < far;
      o.geometry = o.balls[+(d < (lite ? 150 : 350))];
    }
  };
  const [data] = await Promise.all([
    get('pieces.json')
      .then(blob => blob.text())
      .then(JSON.parse),
    buildings(),
    trees(),
    rocks(),
  ]);
  progress(0.98, 'Preparando la vista…');
  const station = pieces({ T, S, patch, height, lite, data });
  const barrio = district({
    cam,
    T,
    S,
    patch,
    houses,
    height,
    lite,
    makeBanks,
    station,
    invalidate: () => {
      half = 0;
    },
  });
  if (staged && !lite) {
    for (const [name, slot, format, priority] of [
      ['bay', ex.uBay, T.RGBAFormat, 0],
      ['bay-r', ex.uRoad, T.RGFormat, 1e6],
      ['far', ex.uFar, T.RGBAFormat, Infinity],
    ]) {
      tasks.push({
        name,
        priority,
        async prepare() {
          const texture = await tex(name, name !== 'bay-r', format, later);
          return [
            {
              texture: true,
              apply() {
                slot.value.dispose();
                slot.value = texture;
              },
            },
          ];
        },
      });
    }
  }
  const background = stages(tasks, lite ? 2 : 3);
  let refresh = 0;
  const step = target => {
    if (background.done) return false;
    const changed = background.step(target?.x ?? cam.position.x, target?.z ?? cam.position.z);
    if (background.done || (changed && performance.now() > refresh)) {
      R.shadowMap.needsUpdate = true;
      refresh = performance.now() + 350;
      return true;
    }
    return changed;
  };
  const setSun = (a, e) => {
    aim(a, e);
    half = 0;
  };
  const shot = (p, t, fov, target, refreshShadow = false) => {
    cam.position.set(...p);
    cam.fov = fov;
    const alt = Math.max(4, p[1] - ground(p[0], p[2]));
    cam.near = Math.min(200, Math.max(2, alt * 0.1));
    cam.updateProjectionMatrix();
    cam.lookAt(...t);
    cam.updateMatrixWorld();
    sky.position.copy(cam.position);
    water.position.set(p[0], 0, p[2]);
    near(p, fov);
    barrio.update(p, target);
    const d = Math.hypot(t[0] - p[0], t[1] - p[1], t[2] - p[2]);
    // Anchor comparison shadows at the stop, independently of the approach.
    light(t[0], t[1], t[2], d, refreshShadow);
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
    step,
    background,
    barrio,
    resize,
    ground,
    setSun,
    over,
    top,
    clear,
    info: R.info,
    patch,
    U,
    noise,
    T,
    time: t => (U.uT.value = t),
  };
}
