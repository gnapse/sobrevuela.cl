import { startMap } from '../portada/mapas.js';
import { staged } from '../portada/progreso.js';
import { vegetation, openCrown, leaves, island } from '../portada/vegetacion.js';
// Rapa Nui scene. Metres from the middle of the island: x east, y altitude above sea level, z south.
import * as T from 'three';
import { sunShadow } from '../portada/sombra.js';
import { unpack } from '../portada/unpack.js';
import { moai, rock, palm, walls, roof, ahu } from './moai.js';
import { town, townMaterial } from './town.js';
const D = 'data/web/';
// lite: for phones, which have far less graphics memory. Ground and coast images at half size, a smaller shadow map
export async function createScene(canvas, W, H, progress = () => {}, { lite = false, first, onFailure } = {}) {
  const sfx = lite ? '-m' : '',
    names = ['raraku', 'tongariki', 'anakena', 'tahai', 'akivi'],
    initial = names.filter(k => !staged || !onFailure || k === first?.id),
    files = [
      'terrain.bin',
      'objects.bin',
      'town.bin',
      ...['land' + sfx, 'sea', 'shore' + sfx, 'surf' + sfx, 'town' + sfx, ...initial.map(n => 'p_' + n)].map(
        n => n + '.avif',
      ),
    ];
  // This page reports just the download before switching to the construction message.
  const get = await startMap(D, files, v => progress(v / 0.6));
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
  R.toneMappingExposure = 1.12;
  const S = new T.Scene(),
    cam = new T.PerspectiveCamera(30, W / H, 20, 200000);
  const sun = new T.Vector3(),
    aim = (a, e) => {
      a *= Math.PI / 180;
      e *= Math.PI / 180;
      sun.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
    };
  aim(300, 30);
  const SH = lite ? 2048 : 8192,
    L = new T.DirectionalLight(new T.Color(1, 0.84, 0.63), 4.9);
  const sc = L.shadow.camera;
  sc.near = 100;
  sc.far = 40000;
  sunShadow(R, L, SH);
  S.add(L, L.target, new T.HemisphereLight(new T.Color(0.42, 0.62, 1), new T.Color(0.34, 0.3, 0.22), 1.15));
  // The shadow map covers more ground when the camera is far away, and moves in steps
  let half = 0;
  const lit = new T.Vector3(1e9, 0, 0);
  const light = (x, y, z, d, force) => {
    const h = 2 ** (Math.round(Math.log2(Math.min(11000, Math.max(110, d * 1.05))) * 1.5) / 1.5);
    if (!force && h === half && Math.hypot(x - lit.x, z - lit.z) < half * 0.2) return;
    half = h;
    sc.left = sc.bottom = -h;
    sc.right = sc.top = h;
    sc.updateProjectionMatrix();
    const tx = (2 * h) / SH;
    L.shadow.normalBias = tx * 1.6;
    L.shadow.bias = (-tx * 3.2) / 40000 - 0.000004;
    lit.set(x, y, z);
    L.target.position.copy(lit);
    L.position.copy(lit).addScaledVector(sun, 18000);
    R.shadowMap.needsUpdate = true;
  };
  const U = { uSun: { value: sun }, uSat: { value: 1.32 }, uT: { value: 0 } };
  const SKY = `vec3 skyc(vec3 r){float h=max(r.y,0.);vec3 c=mix(vec3(.46,.66,.92),vec3(.035,.15,.50),1.-exp(-h*6.));c=mix(c,vec3(.95,.72,.52),.13*exp(-h*13.));
 float s=pow(max(dot(normalize(r.xz+1e-5),normalize(uSun.xz)),0.),3.);c=mix(c,vec3(1.35,1.02,.70),.38*s*exp(-h*5.));float d=max(dot(r,uSun),0.);return c+vec3(1.6,1.15,.7)*pow(d,60.)*.6;}
 vec3 grade(vec3 c,float s){float l=dot(c,vec3(.25,.62,.13));return max(mix(vec3(l),c,s),0.);}
 vec3 haze(vec3 c,vec3 p,float s){vec3 v=p-cameraPosition;float ds=length(v);vec3 rd=v/ds;float hh=(p.y+cameraPosition.y)*.5;float f=1.-exp(-ds*(3.2e-6+1.25e-5*exp(-max(hh,0.)/900.)));vec3 hz=mix(vec3(.36,.53,.80),vec3(.92,.72,.52),.08+.45*pow(max(dot(rd,uSun),0.),4.));return grade(mix(c,hz,f),mix(1.,uSat,s));}`;
  let pid = 0;
  const patch = (m, { v = '', vm = '', f = '', col = '', nor = '', em = '', sat = '1.' } = {}, extra = {}) => {
    const key = 'r' + ++pid;
    m.customProgramCacheKey = () => key;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, { uN: { value: noise } }, extra);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;' + v).replace(
        '#include <project_vertex>',
        `#include <project_vertex>
 vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvW=(modelMatrix*wq).xyz;` + vm,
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
  const aniso = Math.min(16, R.capabilities.getMaxAnisotropy());
  const tex = async (n, format = T.RGBAFormat, read = get) => {
    const im = await createImageBitmap(await read(n + '.avif'), {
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
  const terrain = get('terrain.bin').then(unpack),
    objects = get('objects.bin').then(unpack),
    townD = get('town.bin').then(unpack),
    maps = Promise.all([
      tex('land' + sfx),
      tex('sea'),
      tex('shore' + sfx, T.RedFormat),
      tex('surf' + sfx, T.RedFormat),
      tex('town' + sfx),
    ]),
    pt = Promise.all(names.map(n => (initial.includes(n) ? tex('p_' + n) : null)));
  const [{ head: G, r }, [land, seaT, shore, surf, townT], ptex, { head: TD }, objectData] = await Promise.all([
    terrain,
    maps,
    pt,
    townD,
    objects,
  ]);
  const Z = r.grid(G.rows, G.cols, 0.1),
    PZ = {};
  for (const k of names) {
    const p = G.patch[k];
    p.k = k;
    p.a = PZ[k] = r.grid(p.rows, p.cols, 0.05);
  }
  const lin = (a, w, h, c, r) => {
    const j = Math.min(w - 2, Math.max(0, Math.floor(c))),
      i = Math.min(h - 2, Math.max(0, Math.floor(r))),
      u = c - j,
      v = r - i,
      q = i * w + j;
    return (a[q] * (1 - u) + a[q + 1] * u) * (1 - v) + (a[q + w] * (1 - u) + a[q + w + 1] * u) * v;
  };
  const hit = (x, z, m = 0) => {
    for (const k of names) {
      const p = G.patch[k];
      if (x > p.x + m && x < p.x + p.w - m && z > p.z + m && z < p.z + p.h - m) return p;
    }
  };
  const height = (x, z) => {
      const p = hit(x, z);
      if (p) return lin(p.a, p.cols, p.rows, (x - p.x) / p.step, (z - p.z) / p.step);
      const c = (x - G.x0) / 10,
        r = (z - G.z0) / 10;
      return c < 0 || r < 0 || c > G.cols - 1 || r > G.rows - 1 ? -14 : lin(Z, G.cols, G.rows, c, r);
    },
    ground = (x, z) => Math.max(0, height(x, z));
  // --- Ground. Detail below the resolution of the satellite image is noise made in the shader
  const GF = `uniform sampler2D uLand,uTown;uniform vec4 uL,uTb;vec3 tn;float nz(vec2 p){return texture2D(uN,p).r;}
#ifdef PATCH
uniform float uDetail;uniform sampler2D uP;uniform vec4 uPr;
#endif
`,
    GC = `vec2 lu=(vW.xz-uL.xy)/uL.zw;vec3 gc=texture2D(uLand,lu).rgb;float pm=0.,tm=0.;
{vec2 tu=(vW.xz-uTb.xy)/uTb.zw,e=min(tu,1.-tu)*uTb.zw;vec3 tc=texture2D(uTown,clamp(tu,0.,1.)).rgb;tm=smoothstep(4.,70.,min(e.x,e.y))*smoothstep(.5,3.,vW.y);gc=mix(gc,tc,tm);}
#ifdef PATCH
{vec2 pu=(vW.xz-uPr.xy)/uPr.zw,e=min(pu,1.-pu)*uPr.zw;pm=uDetail*smoothstep(2.,45.,min(e.x,e.y));gc=mix(gc,texture2D(uP,pu).rgb,pm);}
#endif
float dc=length(vW-cameraPosition),nr=1.-smoothstep(90.,480.,dc),nf=1.-smoothstep(900.,5000.,dc),n1=nz(vW.xz/67.)-.5,n2=nz(vW.zx/17.3+.3)-.5,n3=nz(vW.xz/410.)-.5,sl=1.-normalize(vTN).y;
gc*=1.+n3*.35+(n1*.9+n2*.55)*nf*(1.-.85*max(pm,tm*.8));
// Grass seen from close by: tufts of 1 m and less
float g1=nz(mat2(.80,.60,-.60,.80)*vW.xz/11.3),g2=nz(mat2(.39,.92,-.92,.39)*vW.xz/4.1),gr=(1.-.45*tm)*smoothstep(.0,.35,(gc.g-gc.b)/max(gc.g,.01))*(1.-smoothstep(.20,.30,gc.r));gc*=1.+nr*((g1-.5)*1.1+(g2-.5)*1.0)*(.10+.75*gr);gc=mix(gc,gc.grr*vec3(1.05,.86,.5),nr*gr*(.4-.32*tm)*smoothstep(.5,.72,g1));gc.g*=mix(1.,.93,gr);
// Open water between the reeds of the lake in Rano Kau
float lk=(1.-smoothstep(505.,530.,length(vW.xz-vec2(-8985.,7032.))))*(1.-smoothstep(.020,.036,dot(gc,vec3(.33))));gc=mix(gc,vec3(.012,.022,.030),lk);
// Loose basalt stones, and bare rock with layers on the steep sides
float stn=smoothstep(.70,.78,nz(vW.xz/29.+.7))*smoothstep(.45,.6,nz(vW.xz/900.))*nf*(1.-max(pm,tm));gc=mix(gc,vec3(.075,.066,.058),stn*.6);
float rk=smoothstep(.20,.42,sl+n1*.10),ly=nz(vec2((vW.x+vW.z)/260.,vW.y/34.)),l2=nz(vec2((vW.x-vW.z)/60.,vW.y/21.));vec3 rc=mix(vec3(.105,.080,.062),vec3(.205,.145,.105),ly)*(.72+.35*l2+.35*nz(vec2((vW.x+vW.z*.6)/170.,vW.y/83.)));
gc=mix(gc,rc*(.6+1.6*dot(gc,vec3(.33))/.2*.5),rk*.72*(1.-max(pm,tm*.85)));
float wet=smoothstep(2.2,.3,vW.y);gc*=1.-.42*wet;diffuseColor.rgb=gc;`,
    GN = `{float k1=(1.-smoothstep(2500.,9000.,dc)),k2=1.-smoothstep(300.,1500.,dc);vec2 a=(texture2D(uN,vW.xz/67.).gb-.5)*(.34+.8*rk)*k1+(texture2D(uN,vW.xz/11.).gb-.5)*.42*k2+(texture2D(uN,vW.xz/410.).gb-.5)*.35;vec3 n=normalize(vTN);n=normalize(n-vec3(a.x,0.,a.y)*(1.-.5*pm));n=normalize(n+vec3(0.,(l2-.5)*.35*rk,0.));normal=normalize((viewMatrix*vec4(n,0.)).xyz);}`;
  const ex = {
      uLand: { value: land },
      uL: { value: new T.Vector4(...G.land) },
      uTown: { value: townT },
      uTb: { value: new T.Vector4(...TD.box) },
    },
    gm = (p, detail) => {
      const m = new T.MeshLambertMaterial();
      if (p) m.defines = { PATCH: 1 };
      return patch(
        m,
        {
          v: 'varying vec3 vTN;',
          vm: 'vTN=normal;',
          f: 'varying vec3 vTN;' + GF,
          col: GC,
          nor: GN,
          em: 'if(lk>0.){vec3 wv=normalize(vW-cameraPosition),wn=normalize(vec3((texture2D(uN,vW.xz/40.+uT*.01).gb-.5)*.05,1.).xzy);vec3 wr=reflect(wv,wn);wr.y=abs(wr.y);outgoingLight+=lk*skyc(wr)*(.05+.9*pow(1.-max(-wv.y,0.),4.));}',
        },
        p ? { ...ex, ...detail, uPr: { value: new T.Vector4(p.x, p.z, p.w, p.h) } } : ex,
      );
    };
  // One tile: (n+1)² points plus a skirt that hides the cracks between levels of detail
  const index = (nx, nz, s) => {
    const I = [],
      w = nx + 1,
      e = w * (nz + 1);
    for (let r = 0; r < nz; r += s)
      for (let c = 0; c < nx; c += s) {
        const a = r * w + c,
          b = a + s,
          d = a + s * w,
          f = d + s;
        I.push(a, d, b, b, d, f);
      }
    const top = c => [c, e + c],
      bot = c => [nz * w + c, e + w + c],
      lef = r => [r * w, e + 2 * w + r],
      rig = r => [r * w + nx, e + 2 * w + nz + 1 + r];
    for (const [f, n, flip] of [
      [top, nx, 0],
      [bot, nx, 1],
      [lef, nz, 1],
      [rig, nz, 0],
    ])
      for (let i = 0; i < n; i += s) {
        const [a, b] = f(i),
          [c, d] = f(i + s);
        flip ? I.push(a, b, c, c, b, d) : I.push(a, c, b, c, d, b);
      }
    return new T.BufferAttribute(new Uint32Array(I), 1);
  };
  const tile = (nx, nz, step, x0, z0, h, drop, skip) => {
    const w = nx + 1,
      e = w * (nz + 1),
      n = e + 2 * w + 2 * (nz + 1),
      P = new Float32Array(n * 3),
      N = new Int16Array(n * 4);
    const put = (i, c, r, d) => {
      const x = x0 + c * step,
        z = z0 + r * step;
      P[i * 3] = x;
      P[i * 3 + 1] = h(c, r) - d - (skip && skip(x, z) ? 60 : 0);
      P[i * 3 + 2] = z;
      const a = (h(c - 1, r) - h(c + 1, r)) / (2 * step),
        b = (h(c, r - 1) - h(c, r + 1)) / (2 * step),
        l = 32767 / Math.hypot(a, b, 1);
      N[i * 4] = a * l;
      N[i * 4 + 1] = l;
      N[i * 4 + 2] = b * l;
    };
    for (let r = 0; r <= nz; r++) for (let c = 0; c < w; c++) put(r * w + c, c, r, 0);
    for (let c = 0; c < w; c++) {
      put(e + c, c, 0, drop);
      put(e + w + c, c, nz, drop);
    }
    for (let r = 0; r <= nz; r++) {
      put(e + 2 * w + r, 0, r, drop);
      put(e + 2 * w + nz + 1 + r, nx, r, drop);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(P, 3));
    g.setAttribute('normal', new T.BufferAttribute(N, 4, true));
    g.computeBoundingSphere();
    return g;
  };
  const tiles = [],
    N = 64,
    BI = [1, 2, 4].map(s => index(N, N, s)),
    bm = gm(),
    zat = (c, r) => Z[Math.min(G.rows - 1, Math.max(0, r)) * G.cols + Math.min(G.cols - 1, Math.max(0, c))];
  for (let r = 0; r + 1 < G.rows; r += N)
    for (let c = 0; c + 1 < G.cols; c += N) {
      let top = -99;
      for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) top = Math.max(top, zat(c + j, r + i));
      if (top <= 0) continue;
      const x0 = G.x0 + c * 10,
        z0 = G.z0 + r * 10,
        near = names.some(k => {
          const p = G.patch[k];
          return p.x < x0 + N * 10 && p.x + p.w > x0 && p.z < z0 + N * 10 && p.z + p.h > z0;
        }),
        g = tile(N, N, 10, x0, z0, (i, j) => zat(c + i, r + j), 25, near ? (x, z) => hit(x, z, 1) : null);
      for (const k in g.attributes) g.attributes[k].onUpload(free);
      const G3 = BI.map(ix => {
          const q = new T.BufferGeometry();
          q.setAttribute('position', g.attributes.position);
          q.setAttribute('normal', g.attributes.normal);
          q.setIndex(ix);
          q.boundingSphere = g.boundingSphere;
          return q;
        }),
        m = new T.Mesh(G3[0], bm);
      m.castShadow = m.receiveShadow = true;
      S.add(m);
      tiles.push({ m, G3, near, c: g.boundingSphere.center });
    }
  const pmesh = names.map((k, i) => {
    const p = G.patch[k],
      nx = p.cols - 1,
      nz = p.rows - 1,
      h = (c, r) => p.a[Math.min(nz, Math.max(0, r)) * p.cols + Math.min(nx, Math.max(0, c))],
      g = tile(nx, nz, p.step, p.x, p.z, h, 4),
      lo = new T.BufferGeometry();
    lo.setAttribute('position', g.attributes.position);
    lo.setAttribute('normal', g.attributes.normal);
    g.setIndex(index(nx, nz, 1));
    lo.setIndex(index(nx, nz, 4));
    lo.boundingSphere = g.boundingSphere;
    const detail = { uP: { value: ptex[i] ?? land }, uDetail: { value: ptex[i] ? 1 : 0 } };
    const m = new T.Mesh(g, gm(p, detail));
    m.castShadow = m.receiveShadow = true;
    S.add(m);
    return { k, detail, requested: !!ptex[i], m, g, lo, c: g.boundingSphere.center, r: g.boundingSphere.radius };
  });
  // Keep the height grids and the island colour while a local map travels.
  // A late response always belongs to its own mesh, even after a change of course.
  const failed = new Set(),
    ready = [];
  let pending = 0;
  async function request(o) {
    if (o.requested) return;
    o.requested = true;
    pending++;
    try {
      const texture = await tex('p_' + o.k, T.RGBAFormat, async name => {
        const response = await fetch(D + name);
        if (!response.ok) throw Error(name + ': ' + response.status);
        return response.blob();
      });
      const target = texture.clone();
      target.source = new T.Source({ width: texture.image.width, height: texture.image.height });
      target.source.dataReady = false;
      target.needsUpdate = true;
      ready.push({ o, texture, target, row: 0 });
    } catch (error) {
      console.warn('Map detail:', o.k, error);
      failed.add(o);
      onFailure(true);
    } finally {
      pending--;
    }
  }
  const details = {
    approach(place) {
      const o = pmesh.find(o => o.k === place.id);
      if (o) request(o);
    },
    retry() {
      onFailure(false);
      for (const o of failed) {
        o.requested = false;
        request(o);
      }
      failed.clear();
    },
    get done() {
      return !pending && !ready.length && !pmesh.some(o => o.fading);
    },
    step(dt) {
      // Limit the upload to about a megapixel per frame. Only the last
      // strip needs mipmaps. Keep the island colour until all rows are ready.
      if (ready.length) {
        const job = ready[ready.length - 1];
        const { o, texture, target, row } = job;
        const { width, height } = texture.image;
        const end = Math.min(height, row + Math.floor(1000000 / width));
        target.mipmapsAutoUpdate = end === height;
        R.copyTextureToTexture(
          texture,
          target,
          new T.Box2(new T.Vector2(0, row), new T.Vector2(width, end)),
          new T.Vector2(0, row),
        );
        job.row = end;
        if (end === height) {
          ready.pop();
          texture.image.close();
          o.detail.uP.value = target;
          o.fading = true;
        }
      }
      let changed = false;
      for (const o of pmesh)
        if (o.fading) {
          const mix = o.detail.uDetail;
          mix.value = Math.min(1, mix.value + dt / 350);
          o.fading = mix.value < 1;
          changed = true;
        }
      return changed;
    },
  };
  // --- Sea
  const seaM = new T.ShaderMaterial({
    transparent: true,
    uniforms: {
      ...U,
      uN: { value: noise },
      uSea: { value: seaT },
      uShore: { value: shore },
      uSurf: { value: surf },
      uB: { value: new T.Vector4(...G.sea) },
    },
    vertexShader:
      'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}',
    fragmentShader: `varying vec3 vW;uniform vec3 uSun;uniform float uSat,uT;uniform sampler2D uN,uSea,uShore,uSurf;uniform vec4 uB;${SKY}
 vec2 sl(vec2 p){return texture2D(uN,p).gb-.502;}
 void main(){vec2 u=(vW.xz-uB.xy)/uB.zw,e=min(u,1.-u);float in1=smoothstep(0.,.03,min(e.x,e.y));vec3 deep=vec3(.0045,.0095,.0275);vec3 c=mix(deep,texture2D(uSea,u).rgb/6.,in1);
 vec3 V=cameraPosition-vW;float ds=length(V);V/=ds;float t=uT;vec2 p=vW.xz;
 float f0=1.-smoothstep(150.,900.,ds),f1=1.-smoothstep(900.,6000.,ds),f2=1.-smoothstep(6000.,26000.,ds);
 vec2 n=sl(p/9.+vec2(t*.05,t*.03))*.55*f0+sl(p.yx/13.+vec2(-t*.045,t*.02)).yx*.5*f0+sl(p/61.+vec2(t*.018,-t*.012))*.42*f1+sl(p.yx/89.+vec2(t*.012,t*.014)).yx*.36*f1+sl(p/530.+vec2(t*.0035,t*.002))*.26*f2+sl(p/3100.+t*.0004)*.10;
 vec3 N=normalize(vec3(-n.x,1.,-n.y));float nv=max(dot(N,V),.02),F=.02+.98*pow(1.-nv,5.);F=min(F,.62);
 vec3 r=reflect(-V,N);r.y=abs(r.y);vec3 h=normalize(V+uSun);float sh=mix(900.,130.,smoothstep(300.,9000.,ds)),gl=pow(max(dot(N,h),0.),sh)*sh*.0062;
 float swell=texture2D(uN,p/vec2(1900.,700.)+t*.0012).r-.5;
 vec3 col=c*(3.2+1.2*swell)+skyc(r)*F*.78+vec3(1.,.84,.6)*min(gl,3.)*(.22+F*2.4);
 // Foam: where the satellite saw surf over the years, in sets that run to the shore
 float d=(texture2D(uShore,u).r*255.-128.),s=texture2D(uSurf,u).r*in1,q=texture2D(uN,p/47.+vec2(t*.010,-t*.008)).r,q2=texture2D(uN,p/15.-vec2(t*.013,t*.009)).r,wob=(texture2D(uN,p/240.).r-.5)*42.;
 float w=fract((-d+wob)/46.+t*.055),run=smoothstep(.0,.12,w)*(1.-smoothstep(.12,.75,w));
 float fo=smoothstep(.62,.98,s*1.25*(.45+.75*run)+q*.62+q2*.22-.12*step(1.,-d));float edge=smoothstep(-13.,-1.,d+(q-.5)*16.)*(.45+.55*smoothstep(.35,.6,q2))*in1;
 fo=max(fo*step(.02,s),edge*.85*smoothstep(-.02,.10,s+.05));fo*=.12+.88*smoothstep(22.,62.,length(p-vec2(-8503.,2703.)));vec3 fc=vec3(1.02,1.0,.97)*(.72+.42*q2);col=mix(col,fc,clamp(fo,0.,1.)*.92);
 float al=mix(clamp(.35+(-d)/26.,.0,1.),1.,max(fo,1.-in1));al=max(al,F);if(d>14.&&in1>.5)al=0.;
 gl_FragColor=vec4(haze(col,vW,.85),al);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  });
  const seaG = new T.CircleGeometry(190000, 96);
  seaG.rotateX(-Math.PI / 2);
  const sea = new T.Mesh(seaG, seaM);
  sea.renderOrder = 2;
  sea.frustumCulled = false;
  S.add(sea);
  // The crater lakes: Rano Kau is mostly covered by floating reeds, which the image already shows; Rano Raraku is open water
  // --- Objects
  const { head: O, r: o } = objectData,
    M = new T.Matrix4(),
    Q = new T.Quaternion(),
    E = new T.Euler(),
    V = new T.Vector3(),
    K = new T.Vector3(),
    C = new T.Color(),
    rnd = (() => {
      let v = 99;
      return () => {
        v = (Math.imul(v, 1664525) + 1013904223) >>> 0;
        return v / 4294967296;
      };
    })();
  const groups = [],
    inst = (g, m, n, { cast = true, far = 0 } = {}) => {
      const q = new T.InstancedMesh(g, m, n);
      q.castShadow = cast;
      q.receiveShadow = true;
      S.add(q);
      if (far) groups.push({ q, far });
      return q;
    },
    done = (q, pad = 12) => {
      q.computeBoundingSphere();
      q.boundingSphere.radius += pad;
      return q;
    };
  // Houses: walls and roofs apart, so that a roof can keep its slope on any width. Windows and doors are drawn by the shader
  {
    const n = O.houses,
      x = o.diff(n, 3),
      z = o.diff(n, 3),
      [a, l, w, h, shape, rc, wc] = [1, 2, 2, 1, 1, 1, 1].map(k => o.raw(n, k)),
      // aS: a number for the look of each house, and its kind: 0 house, 1 warehouse, 2 bare wood, 3 stone
      HV = 'attribute vec2 aS;varying vec2 vS;varying vec3 vO,vD,vN0;',
      HM =
        'vS=aS;vO=position;vN0=normal;vD=vec3(1.);\n#ifdef USE_INSTANCING\nvD=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));\n#endif\n',
      HF = 'varying vec2 vS;varying vec3 vO,vD,vN0;float h3(float p){return fract(sin(p*78.233+vS.x*41.7)*43758.5);}',
      wm = patch(new T.MeshLambertMaterial(), {
        v: HV,
        vm: HM,
        f: HF + 'float gls;',
        col: `gls=0.;float side=step(.5,abs(vN0.x)),U=mix(vD.x,vD.z,side),u=(mix(vO.x,vO.z,side)+.5)*U,y=vO.y*vD.y,dv=length(vW-cameraPosition),nr=1.-smoothstep(260.,900.,dv);
vec3 wc=diffuseColor.rgb*(.86+.26*texture2D(uN,vW.xz/9.+vW.y/5.).r);wc=mix(wc,vec3(.16,.10,.07),smoothstep(.55,.0,y)*.45);
if(vS.y>1.5&&vS.y<2.5)wc*=1.-.28*nr*step(.86,fract(y/.19));
if(vS.y>2.5){vec2 q=vec2(u/.55,y/.42);q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);wc=mix(wc,vec3(.09,.08,.07)*(.6+.9*h3(floor(q.x)+floor(q.y)*17.)),nr*step(max(f.x,f.y),.43)*step(y,1.1+9.*step(.5,h3(9.))));}
float fl=y>2.75?1.:0.,y1=y-fl*2.7;
if(vS.y>.5&&vS.y<1.5){wc*=1.+.10*nr*sin(u*16.);float gate=step(abs(u-U*.5),min(2.1,U*.3))*step(y,3.4)*side;wc=mix(wc,vec3(.13,.14,.15)*(1.+.25*nr*step(.8,fract(y/.35))),gate*nr);float hi=step(.35,fract(u/3.2))*step(3.5,y)*step(y,4.2)*(1.-side);gls=hi*nr;wc=mix(wc,vec3(.03,.04,.05),gls);}
else if(U>2.4){float N=max(1.,floor(U/2.9)),b=u/U*N,i=floor(b),c=(fract(b)-.5)*U/N,k=h3(i+side*7.+step(0.,vN0.x+vN0.z)*19.+fl*31.);
 float door=step(side,.5)*step(0.,vN0.z)*(1.-fl)*step(abs(i-floor(h3(3.)*N)),.1),hw=k<.55?.62:.95,win=(1.-door)*step(.2,k);
 float inw=step(abs(c),hw)*step(1.,y1)*step(y1,2.05),fr=step(abs(c),hw+.12)*step(.88,y1)*step(y1,2.17);
 wc=mix(wc,mix(vec3(.62,.61,.57),vec3(.17,.09,.05),step(.6,h3(5.))),win*fr*nr);gls=win*inw*nr*step(.05,abs(c))*step(.03,abs(y1-1.6));wc=mix(wc,vec3(.03,.038,.045),gls);
 float dr=door*step(abs(c),.48)*step(y,2.06);wc=mix(wc,mix(vec3(.15,.07,.035),vec3(.30,.28,.24),step(.7,h3(6.))),dr*nr);}
wc*=1.-.35*smoothstep(vD.y-.5,vD.y,y);diffuseColor.rgb=wc;`,
        em: 'if(gls>0.){vec3 rv=reflect(normalize(vW-cameraPosition),normalize((vec4(normal,0.)*viewMatrix).xyz));rv.y=abs(rv.y);outgoingLight+=gls*grade(skyc(rv),.35)*.10;}',
      }),
      rm = patch(new T.MeshLambertMaterial({ side: T.DoubleSide }), {
        v: 'attribute float aP;varying float vP;' + HV,
        vm: 'vP=aP;' + HM,
        f: 'varying float vP;' + HF,
        col: `vec3 rc=diffuseColor.rgb;if(vP<.5)rc=mix(vec3(.50,.45,.37),vec3(.20,.12,.07),step(.5,h3(2.)));else{float sd=step(.5,abs(vN0.x)),u=mix(vO.x*vD.x,vO.z*vD.z,sd),s=mix(vO.z*vD.z,vO.x*vD.x,sd),dv=length(vW-cameraPosition),nr=1.-smoothstep(90.,380.,dv),nm=1.-smoothstep(300.,1100.,dv);
float q1=texture2D(uN,vW.xz/11.+vS.x).r,q2=texture2D(uN,vec2(u/2.3,s/14.)+vS.x).r;rc*=.80+.38*q1;rc*=1.+.17*nr*sin(u*21.);rc*=1.-.13*nm*step(.93,fract(u/.95))-.09*nm*step(.965,fract(s/2.6));
rc*=.93+.14*h3(floor(u/.95)+floor(s/2.6)*13.);float rs=h3(1.);rc=mix(rc,vec3(.20,.095,.055),smoothstep(.85-.5*rs*rs,1.2-.45*rs*rs,q1*.55+q2*.65)*.6);
rc=mix(rc,rc*1.25+.02,nm*smoothstep(.93,.985,vO.y));}diffuseColor.rgb=rc;`,
      }),
      RC = {
        zinc: [0.47, 0.48, 0.48],
        white: [0.68, 0.67, 0.64],
        grey: [0.3, 0.3, 0.3],
        red: [0.27, 0.095, 0.065],
        brown: [0.2, 0.12, 0.09],
        green: [0.11, 0.21, 0.13],
        cream: [0.5, 0.43, 0.32],
        blue: [0.14, 0.24, 0.38],
        dark: [0.13, 0.12, 0.115],
      },
      WC = {
        white: [0.64, 0.62, 0.58],
        cream: [0.56, 0.47, 0.33],
        ochre: [0.5, 0.29, 0.09],
        blue: [0.27, 0.4, 0.5],
        green: [0.28, 0.4, 0.27],
        terracotta: [0.42, 0.17, 0.09],
        wood: [0.2, 0.105, 0.055],
        grey: [0.33, 0.33, 0.32],
        stone: [0.52, 0.5, 0.45],
      },
      gw = walls(),
      gr = [roof(0), roof(1), roof(2)],
      tanks = [],
      frac = v => v - Math.floor(v);
    for (let s = 0; s < n; s += 700) {
      const k = Math.min(700, n - s),
        by = [[], [], []];
      for (let i = s; i < s + k; i++) by[shape[i] & 3].push(i);
      const make = (g, m, L, set) => {
        const c = g.clone(),
          q = inst(c, m, L.length),
          A = new Float32Array(L.length * 2);
        L.forEach((i, j) => {
          const wall = O.walls[wc[i]],
            // The same look for all the parts of a house: they share colours and are side by side in the file
            seed = frac(Math.floor(x[i] / 60) * 0.137 + Math.floor(z[i] / 60) * 0.711 + rc[i] * 0.31);
          A[j * 2] = seed;
          A[j * 2 + 1] = shape[i] > 3 ? 1 : wall == 'wood' ? 2 : wall == 'stone' ? 3 : 0;
          set(q, i, j, seed);
        });
        c.setAttribute('aS', new T.InstancedBufferAttribute(A, 2));
        done(q);
      };
      const base = i => {
        const X = x[i] / 4,
          Y = z[i] / 4,
          t = (a[i] * Math.PI) / 180,
          c = Math.cos(t) * l[i] * 0.2,
          e = Math.sin(t) * l[i] * 0.2;
        return [X, (ground(X, Y) + ground(X + c, Y - e) + ground(X - c, Y + e)) / 3, Y, t];
      };
      make(gw, wm, by.flat(), (q, i, j, seed) => {
        const [X, y, Y, t] = base(i);
        M.compose(V.set(X, y, Y), Q.setFromEuler(E.set(0, t, 0)), K.set(l[i] / 2, h[i] / 10, w[i] / 2));
        q.setMatrixAt(j, M);
        const v = 0.88 + 0.24 * seed;
        q.setColorAt(j, C.setRGB(...WC[O.walls[wc[i]]].map(c => c * v)));
        if (shape[i] < 2 && l[i] * w[i] > 260 && frac(seed * 91.7) < 0.3)
          tanks.push([X + Math.cos(t) * (l[i] / 4 + 1.1), y, Y - Math.sin(t) * (l[i] / 4 + 1.1), seed]);
      });
      by.forEach((L, kd) => {
        if (L.length)
          make(gr[kd], rm, L, (q, i, j, seed) => {
            const [X, y, Y, t] = base(i),
              W = w[i] / 2,
              big = shape[i] > 3,
              o = big ? 0.3 : 0.55;
            M.compose(
              V.set(X, y + h[i] / 10 - 0.02, Y),
              Q.setFromEuler(E.set(0, t, 0)),
              K.set(
                l[i] / 2 + 2 * o,
                big ? Math.min(3.4, W * 0.13 + 0.4) : Math.min(3, W * (0.2 + 0.07 * seed)),
                W + 2 * o,
              ),
            );
            q.setMatrixAt(j, M);
            const v = 0.85 + 0.3 * frac(seed * 37.3);
            q.setColorAt(j, C.setRGB(...RC[O.roofs[rc[i]]].map(c => c * v)));
          });
      });
    }
    // Water tanks next to some houses
    const g = new T.CylinderGeometry(0.62, 0.62, 1, 12).translate(0, 0.5, 0),
      q = inst(g, patch(new T.MeshLambertMaterial()), tanks.length, { far: 1200 });
    tanks.forEach(([X, y, Y, s], i) => {
      q.setMatrixAt(i, M.makeScale(1, 1.9, 1).setPosition(X, y - 0.2, Y));
      q.setColorAt(
        i,
        s < 0.5 ? C.setRGB(0.03, 0.06, 0.13) : s < 0.8 ? C.setRGB(0.03, 0.03, 0.035) : C.setRGB(0.5, 0.42, 0.28),
      );
    });
    done(q);
  }
  // Places drawn one by one
  const TW = town(TD, ground);
  {
    const m = patch(new T.MeshLambertMaterial({ side: T.DoubleSide }), townMaterial);
    for (const [g, far] of TW.solid) {
      const q = new T.Mesh(g, m);
      q.castShadow = q.receiveShadow = true;
      g.computeBoundingSphere();
      q.boundingSphere = g.boundingSphere;
      S.add(q);
      groups.push({ q, far });
    }
    const f = patch(new T.MeshLambertMaterial({ side: T.DoubleSide }), {
      v: 'attribute vec3 aC;varying vec3 vC;',
      vm: 'vC=aC;',
      f: 'varying vec3 vC;',
      col: 'diffuseColor.rgb*=vC;',
    });
    // Small groups by place, so that far ones are not drawn
    for (const { g, l, far } of TW.many) {
      // Small groups by place, so that far ones are not drawn
      const by = {};
      for (const p of l) (by[Math.floor(p[0] / 700) + ',' + Math.floor(p[2] / 700)] ||= []).push(p);
      for (const L of Object.values(by)) {
        const q = inst(g, f, L.length, { far });
        L.forEach(([x, y, z, a, s, c], i) => {
          M.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, (a * Math.PI) / 180, 0)), K.setScalar(s));
          q.setMatrixAt(i, M);
          q.setColorAt(i, C.setRGB(...c));
        });
        done(q, 8);
      }
    }
  }
  // Trees, one group per 1.2 km square, with two levels of detail
  const wood = [],
    coc = [],
    grove = (x, z) => Math.hypot(x - 2280, z + 5190) < 290;
  {
    const n = O.trees,
      x = o.diff(n, 3),
      z = o.diff(n, 3),
      h = o.raw(n, 1),
      geo = (d, s) => {
        const g = new T.IcosahedronGeometry(1, d),
          p = g.attributes.position,
          q = g.attributes.normal;
        for (let i = 0; i < p.count; i++) {
          const X = p.getX(i),
            Y = p.getY(i),
            Z = p.getZ(i),
            k = 0.7 + 0.42 * Math.abs(Math.sin(X * 4.1 + Y * 2.3 + 1) * Math.cos(Z * 4.3 - Y * 2.7));
          p.setXYZ(i, X * k, Y * k, Z * k);
          q.setXYZ(i, X, Y, Z);
        }
        return g;
      };
    const lo = new T.OctahedronGeometry(1.08, 0),
      hi = vegetation ? openCrown(T, 1.04) : geo(3);
    {
      const p = lo.attributes.position,
        q = lo.attributes.normal;
      for (let i = 0; i < p.count; i++) q.setXYZ(i, p.getX(i), p.getY(i), p.getZ(i));
    }
    const mt = [
      patch(new T.MeshLambertMaterial()),
      patch(new T.MeshLambertMaterial(), {
        col: 'float lf=texture2D(uN,vW.xz/4.7+vW.y/3.9).r*.6+texture2D(uN,vec2(vW.x-vW.z,vW.y)/2.3).r*.4;diffuseColor.rgb*=.35+1.3*lf;',
        nor: 'vec3 ln=vec3(texture2D(uN,vW.xy/2.7).g,texture2D(uN,vW.yz/2.9).b,texture2D(uN,vW.xz/3.1).g)-.5;normal=normalize(normal+ln*1.5);',
      }),
    ];
    let s = 0;
    for (const k of O.tiles) {
      const a = new T.InstancedMesh(lo, mt[0], k);
      for (let j = 0; j < k; j++) {
        const i = s + j,
          X = x[i] / 2,
          Y = z[i] / 2,
          coco = grove(X, Y);
        if (coco && i % 6 < 5) coc.push([X, Y]);
        const H = coco ? 0.01 : h[i] / 10,
          r = rnd(),
          w = H * (0.4 + 0.16 * rnd());
        M.makeRotationY(i);
        M.scale(K.set(w, H * 0.5, w));
        M.setPosition(X, ground(X, Y) + H * 0.45, Y);
        a.setMatrixAt(j, M);
        a.setColorAt(
          j,
          vegetation
            ? leaves(C, island, X, Y, r)
            : H > 7
              ? C.setRGB(0.052 + 0.03 * r, 0.078 + 0.035 * r, 0.034 + 0.01 * r)
              : C.setRGB(0.045 + 0.05 * r, 0.095 + 0.045 * r, 0.026 + 0.012 * r),
        );
      }
      done(a);
      const b = new T.InstancedMesh(hi, mt[1], 0);
      b.count = k;
      b.instanceMatrix = a.instanceMatrix;
      b.instanceColor = a.instanceColor;
      b.boundingSphere = a.boundingSphere;
      for (const q of [a, b]) {
        q.castShadow = q.receiveShadow = true;
        S.add(q);
      }
      b.visible = false;
      wood.push({ lo: a, hi: b, c: a.boundingSphere.center, r: a.boundingSphere.radius });
      s += k;
    }
  }
  // Statues. Kinds: 0 whole, 1-3 with topknot (2 tapered, 3 with eyes), 4 broken head, 5 no head, 6 stump, 7 half buried, 8 lying
  const NO = `float a1=texture2D(uN,vW.xz/5.3+vW.y/7.1).r,a2=texture2D(uN,vec2(vW.x+vW.z,vW.y)/2.1).r,a3=texture2D(uN,vec2(vW.x-vW.z,vW.y*.35)/6.).r;`,
    NB =
      '{vec3 q=vec3(texture2D(uN,vW.xy/1.9).g,texture2D(uN,vW.yz/1.7).b,texture2D(uN,vW.xz/1.8).g)-.5;normal=normalize(normal+(viewMatrix*vec4(q,0.)).xyz*.75);}';
  const tuff = patch(new T.MeshLambertMaterial(), {
      col:
        NO +
        'diffuseColor.rgb*=.5+a1;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.285,.24),smoothstep(.50,.85,a2)*.42);diffuseColor.rgb*=.5+.75*smoothstep(.25,.65,a3);',
      nor: NB,
    }),
    red = patch(new T.MeshLambertMaterial({ color: new T.Color(0.21, 0.068, 0.042) }), {
      col:
        NO +
        'diffuseColor.rgb*=.6+.8*a1;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.24,.2),smoothstep(.6,.75,a2)*.4);',
      nor: NB,
    });
  {
    const kind = [
        [0, 1],
        [0, 1],
        [0, 1],
        [0, 1],
        [0, 0.86],
        [0, 0.585],
        [0, 0.33],
        [0.4, 1],
        [0, 1],
      ],
      by = {};
    O.moai.forEach(m => {
      const k = kind[m[5]].join() + (m[5] == 8 ? 'l' : '');
      (by[k] ||= []).push(m);
    });
    const hats = [];
    for (const k in by) {
      const l = by[k],
        [f, t] = kind[l[0][5]],
        kd = l[0][5],
        q = inst(
          kd == 8 ? moai(16, 26) : kd == 7 ? moai(36, 48, f, t) : moai(64, Math.round(110 * (t - f)), f, t),
          tuff,
          l.length,
          { far: kd == 8 ? 2600 : kd == 7 ? 4000 : 7000 },
        );
      l.forEach(([x, z, h, w, face, kk, tilt], i) => {
        const a = O.ahu.find(a => kk < 7 && Math.hypot(a.x - x, a.z - z) < a.core[0]),
          y =
            height(
              a ? a.x + Math.sin((a.face * Math.PI) / 180) * 6 : x,
              a ? a.z - Math.cos((a.face * Math.PI) / 180) * 6 : z,
            ) + (a ? a.core[2] - 0.05 : 0),
          ry = Math.PI - (face * Math.PI) / 180;
        if (kk == 8) {
          M.compose(
            V.set(x, ground(x, z) + h * 0.05, z),
            Q.setFromEuler(E.set((Math.PI / 2) * 0.98, ry, 0, 'YXZ')),
            K.set(h * w, h, h * 1.0),
          );
        } else {
          const full = h / (t - f);
          M.compose(
            V.set(x, y - (kk == 7 ? 0.3 : 0), z),
            Q.setFromEuler(
              E.set(
                ((tilt || 0) * Math.PI) / 180 - (kk < 7 ? 0.012 : 0),
                ry + (kk < 7 ? (rnd() - 0.5) * 0.05 : 0),
                0,
                'YXZ',
              ),
            ),
            K.set(kk == 7 ? full * 0.4 : full * w, h, full * (0.92 + rnd() * 0.16)),
          );
        }
        q.setMatrixAt(i, M);
        const v = 0.85 + 0.3 * rnd();
        q.setColorAt(
          i,
          kk == 7 ? C.setRGB(0.165 * v, 0.142 * v, 0.103 * v) : C.setRGB(0.178 * v, 0.142 * v, 0.102 * v),
        );
        if (kk > 0 && kk < 4) hats.push({ x, y: y + h, z, h, w, kk, ry });
      });
      done(q);
    }
    const hat = t => {
      const pr =
          t == 2
            ? [
                [0, 0],
                [0.86, 0],
                [1, 0.12],
                [0.9, 0.55],
                [0.66, 1],
                [0, 1.02],
              ]
            : [
                [0, 0],
                [0.92, 0],
                [1, 0.1],
                [1, 0.9],
                [0.93, 1],
                [0.45, 1.02],
                [0.42, 1.3],
                [0.34, 1.36],
                [0, 1.38],
              ],
        g = new T.LatheGeometry(
          pr.map(p => new T.Vector2(...p)),
          22,
        );
      return g;
    };
    for (const t of [1, 2]) {
      const l = hats.filter(h => (h.kk == 2) == (t == 2));
      if (!l.length) continue;
      const q = inst(hat(t), red, l.length, { far: 7000 });
      l.forEach((h, i) => {
        const r = h.h * h.w * 0.43;
        M.compose(
          V.set(h.x + Math.sin(h.ry) * h.h * 0.02, h.y - 0.06, h.z + Math.cos(h.ry) * h.h * 0.02),
          Q.setFromEuler(E.set(0, h.ry + i, 0)),
          K.set(r, h.h * 0.165, r),
        );
        q.setMatrixAt(i, M);
      });
      done(q);
    }
    const e = hats.find(h => h.kk == 3);
    if (e) {
      const w = new T.MeshLambertMaterial({ color: 0xf4f0e6 }),
        b = new T.MeshLambertMaterial({ color: 0x2a1512 });
      for (const s of [-1, 1])
        for (const [m, k, d] of [
          [w, 1, 0],
          [b, 0.5, 0.012],
        ]) {
          const q = new T.Mesh(new T.SphereGeometry(1, 14, 10), m);
          q.position
            .set(e.x, e.y - e.h * 0.135, e.z)
            .add(V.set(s * e.h * e.w * 0.175, 0, e.h * (0.078 + d)).applyEuler(E.set(0, e.ry, 0, 'XYZ')));
          q.rotation.y = e.ry;
          q.scale.set(e.h * 0.038 * k, e.h * 0.017 * (k < 1 ? 0.8 : 1), e.h * 0.012);
          q.castShadow = false;
          S.add(q);
        }
    }
  }
  // Platforms
  const wall = patch(new T.MeshLambertMaterial(), {
    v: 'attribute float aP;varying float vP;varying vec3 vO,vON;',
    vm: 'vP=aP;vO=position;vON=normal;',
    f: 'varying float vP;varying vec3 vO,vON;float h2(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}',
    col: `vec2 uv=vP>.5?vO.xz:vec2(abs(vON.x)>.7?vO.z:vO.x,vO.y);vec2 cs=vP>.5?vec2(.62,.55):vec2(1.15,.52);vec2 cq=uv/cs;cq.x+=.5*mod(floor(cq.y),2.)+.35*h2(vec2(floor(cq.y),3.));vec2 ci=floor(cq),cf=fract(cq);float wd=.72+.2*h2(ci);float gap=min(min(cf.x,1.-cf.x)*cs.x,min(cf.y,1.-cf.y)*cs.y);float bl=smoothstep(.0,.10,gap+(texture2D(uN,uv/3.).r-.5)*.10);vec3 sc=mix(vec3(.080,.070,.060),vec3(.165,.140,.115),h2(ci+7.))*(.55+.9*texture2D(uN,uv/2.3).r);diffuseColor.rgb=sc*(.35+.65*bl);if(vP>.5){float e1=texture2D(uN,vW.xz/3.7).r,e2=texture2D(uN,vW.zx/1.3).r;vec3 dirt=vP>1.5?mix(vec3(.050,.066,.020),vec3(.12,.095,.045),smoothstep(.4,.65,e1)):vec3(.135,.105,.075);diffuseColor.rgb=mix(dirt*(.5+e2),diffuseColor.rgb*1.1,vP>1.5?0.:smoothstep(.55,.62,e1)*.8);}`,
    nor: 'normal=normalize(normal+(viewMatrix*vec4((vec3(h2(ci),h2(ci+3.),h2(ci+5.))-.5)*.35*step(vP,.5),0.)).xyz);',
  });
  const rocks = [...TW.rocks];
  for (const a of O.ahu) {
    const g = ahu(a),
      m = new T.Mesh(g, wall),
      f = (a.face * Math.PI) / 180,
      sn = Math.sin(f),
      cs = -Math.cos(f),
      y = height(a.x + sn * 6, a.z + cs * 6);
    m.position.set(a.x, y, a.z);
    m.rotation.y = Math.PI - f;
    m.castShadow = m.receiveShadow = true;
    m.updateMatrixWorld();
    S.add(m);
    a.y = y;
    const put = (u, v, h, s) => {
        V.set(u, h, v).applyMatrix4(m.matrixWorld);
        rocks.push([V.x, V.y, V.z, s, 0]);
      },
      [L, Dp, Hh] = a.core;
    for (let i = 0; i < L * a.ramp * 1.25; i++) {
      const v = rnd();
      put((rnd() - 0.5) * L, Dp / 2 + v * a.ramp, Hh * 0.62 * (1 - v) - 0.4 * v + 0.02, 0.17 + 0.24 * rnd());
    }
    for (let i = 0; i < a.wing[0] * 1.1; i++) {
      const u = (rnd() - 0.5) * a.wing[0] * 1.04,
        s = rnd() < 0.5 ? -1 : 1,
        v = s * (a.wing[1] / 2 + rnd() * rnd() * 7);
      if (s > 0 && Math.abs(u) < L / 2 + 2) continue;
      V.set(u, 0, v).applyMatrix4(m.matrixWorld);
      rocks.push([V.x, height(V.x, V.z) + 0.05, V.z, 0.25 + 0.75 * rnd() * rnd(), 1]);
    }
  }
  // Loose rocks on the shore and in the grass near the platforms
  const beach = (x, z) => Math.hypot((x - 2297) * 1.0, (z + 5264) * 0.8) < 128 || Math.hypot(x - 2280, z + 5190) < 75;
  for (const [k, n, g] of [
    ['tongariki', 9000, 900],
    ['anakena', 5000, 450],
    ['tahai', 6000, 350],
    ['akivi', 0, 500],
  ]) {
    const p = G.patch[k];
    let c = 0;
    for (let i = 0; i < n * 14 && c < n; i++) {
      const x = p.x + rnd() * p.w,
        z = p.z + rnd() * p.h,
        h = height(x, z);
      if (h < -1.4 || h > 3.4 || beach(x, z)) continue;
      c++;
      const s = 0.35 + 2.5 * rnd() ** 5;
      rocks.push([x, h + s * 0.1, z, s, 1]);
    }
    for (let i = 0; i < g; i++) {
      const x = p.x + rnd() * p.w,
        z = p.z + rnd() * p.h,
        h = height(x, z);
      if (h > 3.4 && !beach(x, z)) rocks.push([x, h, z, 0.2 + 0.8 * rnd() ** 3, 1]);
    }
  }
  {
    const m = patch(new T.MeshLambertMaterial(), {
        col: 'diffuseColor.rgb*=.55+.95*texture2D(uN,vW.xz/3.1+vW.y/2.7).r;diffuseColor.rgb*=1.-.45*smoothstep(1.4,.2,vW.y);',
        nor: NB,
      }),
      g = [rock(1, 1), rock(1, 4)];
    for (let s = 0; s < rocks.length; ) {
      let e = s;
      const [x0, , z0] = rocks[s];
      while (e < rocks.length && e - s < 4000 && Math.hypot(rocks[e][0] - x0, rocks[e][2] - z0) < 900) e++;
      const q = inst(g[s % 2], m, e - s, { far: 2600 });
      for (let i = s; i < e; i++) {
        const [x, y, z, r, b] = rocks[i];
        M.compose(
          V.set(x, y, z),
          Q.setFromEuler(E.set(rnd() * 0.5, rnd() * 7, rnd() * 0.5)),
          K.set(r * (0.8 + 0.5 * rnd()), r * (0.7 + 0.5 * rnd()), r),
        );
        q.setMatrixAt(i - s, M);
        const v = 0.7 + 0.6 * rnd();
        q.setColorAt(i - s, b ? C.setRGB(0.085 * v, 0.073 * v, 0.063 * v) : C.setRGB(0.115 * v, 0.098 * v, 0.08 * v));
      }
      done(q, 3);
      s = e;
    }
  }
  // Coconut palms behind the beach at Anakena. Their places are invented, near where photos show the groves
  {
    const m = patch(new T.MeshLambertMaterial({ side: T.DoubleSide }), {
        v: 'attribute float aP;varying float vP;',
        vm: 'vP=aP;',
        f: 'varying float vP;',
        col: 'diffuseColor.rgb=vP<.5?vec3(.24,.19,.14):diffuseColor.rgb;',
        em: 'if(vP>.5)outgoingLight+=diffuseColor.rgb*vec3(.9,.8,.35)*.28;',
      }),
      l = [],
      bad = (x, z) => {
        for (const a of O.ahu) if (Math.hypot(a.x - x, a.z - z) < a.wing[0] / 2 + 9) return true;
        return false;
      };
    for (const [cx, cz, rx, rz, n] of [
      [2215, -5150, 26, 40, 34],
      [2425, -5165, 20, 30, 24],
      [2170, -5290, 16, 20, 8],
    ])
      for (let i = 0; i < n; i++) {
        const a = rnd() * 7,
          r = Math.sqrt(rnd()),
          x = cx + Math.cos(a) * r * rx,
          z = cz + Math.sin(a) * r * rz;
        if (!bad(x, z) && height(x, z) > 2 && !l.some(p => Math.hypot(p[0] - x, p[1] - z) < 4)) l.push([x, z]);
      }
    for (const [x, z] of coc)
      if (!bad(x, z) && !beach(x, z) && !l.some(p => Math.hypot(p[0] - x, p[1] - z) < 3.6)) l.push([x, z]);
    // The other palms are on the map
    for (const p of TD.palms) if (!grove(...p)) l.push([...p, 1]);
    const q = inst(palm(), m, l.length, { far: 9000 });
    l.forEach(([x, z, k], i) => {
      const h = (k ? 6 : 9) + 6 * rnd();
      M.compose(
        V.set(x, height(x, z) - 0.1, z),
        Q.setFromEuler(E.set((rnd() - 0.5) * 0.1, rnd() * 7, (rnd() - 0.5) * 0.1)),
        K.set(h * 0.95, h, h * 0.95),
      );
      q.setMatrixAt(i, M);
      const v = 0.8 + 0.5 * rnd();
      q.setColorAt(i, C.setRGB(0.062 * v, 0.098 * v, 0.022 * v));
    });
    done(q);
  }
  // --- Sky with a few thin clouds near the horizon
  const sky = new T.Mesh(
    new T.SphereGeometry(180000, 64, 48),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { ...U, uN: { value: noise } },
      vertexShader:
        'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec3 d;uniform vec3 uSun;uniform float uSat,uT;uniform sampler2D uN;' +
        SKY +
        `void main(){vec3 r=normalize(d),c=skyc(r);if(r.y>0.){vec2 p=r.xz/(r.y+.06);float a=texture2D(uN,p*.045+uT*.00006).r*.62+texture2D(uN,p*.17+.4).r*.38;float k=smoothstep(.52,.74,a)*smoothstep(0.,.07,r.y);c=mix(c,vec3(1.05,1.,.97)*(1.15-.35*a),k*.6);}
 vec3 hz=mix(vec3(.36,.53,.80),vec3(.92,.72,.52),.08+.45*pow(max(dot(r,uSun),0.),4.));c=mix(hz,c,smoothstep(-.004,.05,r.y));gl_FragColor=vec4(grade(c,mix(1.,uSat,.5)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;}`,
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
    sea.position.set(p[0], 0, p[2]);
    const d = Math.hypot(t[0] - p[0], t[1] - p[1], t[2] - p[2]);
    light(t[0], t[1], t[2], d);
    for (const o of tiles) {
      const e = (o.c.distanceTo(cam.position) * fov) / 30;
      o.m.geometry = o.G3[o.near || e < 4200 ? 0 : e < 11000 ? 1 : 2];
    }
    for (const o of pmesh) {
      const distance = o.c.distanceTo(cam.position) - o.r;
      o.m.geometry = distance < 1800 ? o.g : o.lo;
      if (!o.requested && distance < 3000) request(o);
    }
    for (const o of wood) {
      const k = o.c.distanceTo(cam.position) - o.r < 1100;
      o.hi.visible = k;
      o.lo.visible = !k;
    }
    for (const g of groups)
      g.q.visible = g.q.boundingSphere.center.distanceTo(cam.position) - g.q.boundingSphere.radius < g.far;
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
  return { details, R, S, height, seen, cam, shot, resize, ground, setSun, T, time: t => (U.uT.value = t) };
}
