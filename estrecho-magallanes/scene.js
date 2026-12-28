// Strait of Magellan scene, copied from canal-beagle/. Metres from 53.4° S 71.5° W: x east, y altitude above sea level, z south.
import { city } from './ciudad.js';
import * as T from 'three';
import { sunShadow } from '../portada/sombra.js';
import { unpack } from '../portada/unpack.js';
const D = 'data/web/';
// Grids of heights, from the finest to the horizon. NEAR: with an image of their own. IN: which ones cut a hole in each
const NEAR = ['arenas', 'sur', 'oeste'],
  LV = [...NEAR, 'mid', 'far'],
  IN = { mid: ['arenas', 'sur', 'oeste'], far: ['mid'] };
// lite: for phones, which have far less graphics memory. Images at half size, half the points of the ground, a smaller shadow map
export async function createScene(canvas, W, H, progress = () => {}, { lite = false } = {}) {
  const sfx = lite ? '-m' : '',
    files = ['terrain' + sfx + '.bin', ...[...NEAR.map(n => n + sfx), 'mid' + sfx, 'far' + sfx].map(n => n + '.avif')],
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
  const S = new T.Scene(),
    cam = new T.PerspectiveCamera(30, W / H, 20, 1400000);
  const sun = new T.Vector3(),
    aim = (a, e) => {
      a *= Math.PI / 180;
      e *= Math.PI / 180;
      sun.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).normalize();
    };
  aim(46, 38);
  const SH = lite ? 2048 : 8192,
    L = new T.DirectionalLight(new T.Color(1, 0.9, 0.76), 4.7);
  const sc = L.shadow.camera;
  sc.near = 100;
  sc.far = 240000;
  sunShadow(R, L, SH);
  S.add(L, L.target, new T.HemisphereLight(new T.Color(0.5, 0.68, 1), new T.Color(0.32, 0.31, 0.29), 1.25));
  // The shadow map covers more ground when the camera is far away, and moves in steps
  let half = 0;
  const lit = new T.Vector3(1e9, 0, 0);
  const light = (x, y, z, d, force) => {
    const minimum = d < 700 && Math.hypot(x - 39592, z + 26250) < 1500 ? 160 : 900;
    const h = 2 ** (Math.round(Math.log2(Math.min(110000, Math.max(minimum, d * 0.95))) * 1.5) / 1.5);
    if (!force && h === half && Math.hypot(x - lit.x, z - lit.z) < half * 0.2) return;
    half = h;
    sc.left = sc.bottom = -h;
    sc.right = sc.top = h;
    sc.updateProjectionMatrix();
    const tx = (2 * h) / SH;
    L.shadow.normalBias = tx * 1.8;
    L.shadow.bias = (-tx * 3.2) / 240000 - 0.000002;
    lit.set(x, y, z);
    L.target.position.copy(lit);
    L.position.copy(lit).addScaledVector(sun, 120000);
    R.shadowMap.needsUpdate = true;
  };
  const U = { uSun: { value: sun }, uSat: { value: 1.22 }, uT: { value: 0 } };
  const SKY = `vec3 skyc(vec3 r){float h=max(r.y,0.);vec3 c=mix(vec3(.55,.70,.90),vec3(.05,.17,.48),1.-exp(-h*5.));c=mix(c,vec3(.93,.90,.86),.10*exp(-h*13.));
 float s=pow(max(dot(normalize(r.xz+1e-5),normalize(uSun.xz)),0.),3.);c=mix(c,vec3(1.2,1.14,1.02),.30*s*exp(-h*5.));float d=max(dot(r,uSun),0.);return c+vec3(1.5,1.35,1.1)*pow(d,60.)*.5;}
 vec3 grade(vec3 c,float s){float l=dot(c,vec3(.25,.62,.13));return max(mix(vec3(l),c,s),0.);}
 vec3 haze(vec3 c,vec3 p,float s){vec3 v=p-cameraPosition;float ds=length(v);vec3 rd=v/ds;float hh=(p.y+cameraPosition.y)*.5;float dy=max(abs(cameraPosition.y-p.y),1.)/7000.;float f=1.-exp(-ds*(2.6e-6*(1.-exp(-dy))/dy+6.5e-6*exp(-max(hh,0.)/1100.)));vec2 eb=vec2(430000.,330000.)-abs(p.xz);f=max(f,1.-smoothstep(4000.,110000.,min(eb.x,eb.y)));vec3 hz=mix(vec3(.45,.60,.82),vec3(.96,.92,.84),.06+.40*pow(max(dot(rd,uSun),0.),4.));return grade(mix(c,hz,f),mix(1.,uSat,s));}`;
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
  // In the order of the file
  for (const k in G) {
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
  // --- Ground. Detail below the 10 m of the satellite image is made in the shader: the edge between rock and snow, the cracks of the ice, the grain of the forest
  const box = k => new T.Vector4(G[k].x0, G[k].z0, G[k].w, G[k].h);
  // These samplers are only present on the Punta Arenas tiles.
  const streets = { uRoads: { value: null }, uCentre: { value: null }, uLoaded: { value: false } };
  let town;
  const loadCity = async () => {
    town = await city({ ground, patch, lite, tex });
    S.add(town.group);
    streets.uRoads.value = town.roads;
    streets.uCentre.value = town.centre;
    streets.uLoaded.value = true;
    half = 0;
  };
  const GF = `uniform sampler2D uMid,uFar;uniform vec4 uMb,uFb;varying vec3 vTN;float nz(vec2 p){return texture2D(uN,p).r;}
#ifdef NEAR
#ifdef CITY
uniform sampler2D uRoads,uCentre;
uniform bool uLoaded;
#endif
uniform sampler2D uNear;uniform vec4 uNb;
#endif
float edge(vec2 u,vec4 b,float a,float c){vec2 e=min(u,1.-u)*b.zw;return smoothstep(a,c,min(e.x,e.y));}
float wa=0.,snow=0.,ice=0.;
`;
  const GC = `vec3 tn=normalize(vTN);float dc=length(vW-cameraPosition),sl=1.-tn.y;
vec2 fu=(vW.xz-uFb.xy)/uFb.zw,mu=(vW.xz-uMb.xy)/uMb.zw;vec4 gt=texture2D(uFar,fu);
#ifndef FAR
gt=mix(gt,texture2D(uMid,mu),edge(mu,uMb,60.,4000.));
#endif
#ifdef NEAR
{vec2 nu=(vW.xz-uNb.xy)/uNb.zw;
gt=mix(gt,texture2D(uNear,nu),edge(nu,uNb,20.,900.));
}
#endif
vec3 gc=gt.rgb;wa=smoothstep(.35,.65,(1.-gt.a)*2.);
float lm=dot(gc,vec3(.3,.5,.2)),nf=1.-smoothstep(1500.,12000.,dc),nr=1.-smoothstep(400.,3500.,dc),land=1.-wa;
float n1=nz(vW.xz/97.)-.5,n2=nz(vW.zx/23.3+.3)-.5,n3=nz(vec2(vW.x+vW.z*.3,vW.z-vW.x*.3)/7.1)-.5;
snow=smoothstep(.22,.50,lm+(n1*.10+n2*.16*nf)*(1.-smoothstep(.5,.8,lm)))*land;
ice=snow*smoothstep(.005,.05,gc.b-gc.r)*(1.-smoothstep(.62,.80,lm));
gc*=1.+land*(1.-snow)*(n1*.35*nf+n2*.55*nf+n3*.5*nr);
gc*=1.+ice*(n2*.3*nf+n3*.35*nr);
gc*=1.+land*(1.-snow)*.35;
#ifdef CITY
if(uLoaded && dc<12500.){
 vec4 cityBox=vec4(35500.,-33000.,8000.,12000.),core=vec4(38900.,-26700.,1500.,1500.);
 vec2 u=(vW.xz-cityBox.xy)/cityBox.zw,v=(vW.xz-core.xy)/core.zw;
 float w=edge(u,cityBox,10.,300.)*(1.-smoothstep(6500.,12500.,dc));
 vec4 road=mix(texture2D(uRoads,u),texture2D(uCentre,v),edge(v,core,2.,60.));
 float sea=step(road.r+.042,road.b)*road.a;
 wa=mix(wa,sea,w);
 vec3 landColor=mix(mix(gc,vec3(.19,.174,.143),.42),road.rgb,road.a);
 gc=mix(gc,mix(landColor,vec3(.008,.028,.047),sea)*(1.+n2*.14+n3*.12),w);
}
#endif
diffuseColor.rgb=gc;`;
  const GN = `{float k1=1.-smoothstep(2500.,14000.,dc),k2=1.-smoothstep(300.,2500.,dc),rg=land*mix(1.,.18+ice*.5,snow);vec2 a=((texture2D(uN,vW.xz/97.).gb-.5)*.5*k1+(texture2D(uN,vW.xz/17.).gb-.5)*.55*k2)*rg;
vec3 n=normalize(tn-vec3(a.x,0.,a.y));n=normalize(mix(n,vec3(0.,1.,0.),wa));normal=normalize((viewMatrix*vec4(n,0.)).xyz);}`;
  // Water: the sky on small waves over the colour of the image. Snow shines a little toward the sun
  const GE = `
if(wa>.01){vec3 V=normalize(cameraPosition-vW);float kw=1.-smoothstep(1500.,30000.,dc);vec2 q=(texture2D(uN,vW.xz/310.+uT*.0035).gb+texture2D(uN,vW.zx/173.-uT*.005).gb-1.)*.10*(.25+.75*kw)+(texture2D(uN,vW.xz/41.+uT*.012).gb+texture2D(uN,vW.zx/23.-uT*.016).gb-1.)*.12*(1.-smoothstep(300.,4000.,dc));
vec3 N=normalize(vec3(-q.x,1.,-q.y));float F=.02+.98*pow(1.-max(dot(N,V),.04),5.);vec3 r=reflect(-V,N);r.y=abs(r.y)+.02;
vec3 w=diffuseColor.rgb*1.25*(.8+.4*nz(vW.xz/2900.+uT*.0002));outgoingLight=mix(outgoingLight,mix(w,skyc(normalize(r))*.8,clamp(F,0.,.7)),wa);}
{vec3 V=normalize(cameraPosition-vW),Nw=normalize((vec4(normal,0.)*viewMatrix).xyz),H=normalize(V+uSun);float su=clamp(dot(outgoingLight,vec3(.33))/max(dot(diffuseColor.rgb,vec3(.33)),.05)*.8,0.,1.);outgoingLight+=vec3(1.,.95,.86)*pow(max(dot(Nw,H),0.),50.)*snow*su*.12;}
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
      m.defines = { [near ? 'NEAR' : k.toUpperCase()]: 1 };
      if (k === 'arenas') m.defines.CITY = 1;
      return patch(
        m,
        { v: 'varying vec3 vTN;', vm: 'vTN=normal;', f: GF, col: GC, nor: GN, em: GE },
        near ? { ...ex, ...(k === 'arenas' ? streets : {}), uNear: { value: im[k] }, uNb: { value: box(k) } } : ex,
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
    new T.SphereGeometry(1300000, 64, 48),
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
 vec3 hz=mix(vec3(.45,.60,.82),vec3(.96,.92,.84),.06+.40*pow(max(dot(r,uSun),0.),4.));c=mix(hz,c,smoothstep(-.012,.045,r.y));gl_FragColor=vec4(grade(c,mix(1.,uSat,.5)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;}`,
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
    cam.near = Math.min(5000, Math.max(1.5, alt * 0.12));
    cam.updateProjectionMatrix();
    cam.lookAt(...t);
    cam.updateMatrixWorld();
    sky.position.copy(cam.position);
    const d = Math.hypot(t[0] - p[0], t[1] - p[1], t[2] - p[2]);
    if (town) {
      const visible = Math.hypot(p[0] - 39592, p[1], p[2] + 26250) < 15000;
      if (visible !== town.group.visible) half = 0;
      town.group.visible = visible;
      if (visible) town.show(cam.position);
    }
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
    loadCity,
    ground,
    setSun,
    patch,
    U,
    noise,
    T,
    time: t => (U.uT.value = t),
  };
}
