import { treeJobs } from '../portada/arboleda.js';
import { vegetation, openCrown, leaves, mediterranean } from '../portada/vegetacion.js';
// Santiago scene. Metres from Costanera Center: x east, y altitude above sea level, z south.
import { central, trench, overRoad } from './central.js';
import { detailsEnabled } from '../portada/detalle.js';
import { sectors } from '../portada/sectores.js';
import { mapSizes, startMap } from '../portada/mapas.js';
import * as T from 'three';
import { sunShadow } from '../portada/sombra.js';
import { createLanes } from './lanes.js';
import { picture } from './picture.js';
import { unpack } from '../portada/unpackraw.js';
const D = 'data/web/';
// river.bin: one mesh, and for each ground mesh (whole, every second point) the squares to leave out (L) and what is left of them
const openRiver = ({ head: h, r }) => {
  const o = { X: r.diff(h.v, 3), Z: r.diff(h.v, 3), Y: r.diff(h.v, 3), A: r.raw(h.v, 1) };
  o.C = [0, 1, 2].map(() => r.raw(h.v, 1));
  o.S = r.diff(h.v, 3);
  o.U = r.diff(h.v, 3);
  o.I = new Uint32Array(r.diff(h.i, 3));
  o.cut = h.cut.map(([l, v, i]) => ({ L: r.diff(l, 3), X: r.diff(v, 3), Z: r.diff(v, 3), I: r.diff(i, 3) }));
  return o;
};
let FILM = globalThis.FILM; // FILM: slower, finer settings for rendered video
// staged: the big buildings and small ground images first, so that the city shows sooner. The rest comes with step(), see stages.py
// lite: for phones, which have far less graphics memory. Ground images at half size, terrain with half the points, smaller shadow and reflection maps
export async function createScene(canvas, W, H, progress = () => {}, { lite = false, staged = false } = {}) {
  // Direct still and video renders need a deterministic scene without asynchronous trim.
  const towers = staged && detailsEnabled ? [] : null;
  const sizes = await mapSizes(D),
    images = ['near', 'near_ne', 'near_nn', 'far', 'far_ne', 'far_nn', 'city', 'roads'];
  // Data downloaded before the stages has no files for them
  staged &&= !!sizes['buildings-1.bin'] && images.every(n => sizes[n + '-s.avif']);
  const treeFile =
    staged && new URLSearchParams(location.search).get('etapas') !== '0' && sizes['stages/trees.bin']
      ? 'stages/trees.bin'
      : 'trees.bin';
  const full = lite ? '-m' : '',
    sfx = staged ? '-s' : full,
    houses = staged ? 'buildings-1.bin' : 'buildings.bin',
    files = ['terrain.bin', treeFile, houses, 'heroes.bin', ...images.map(n => n + sfx + '.avif')];
  // The river came later: data downloaded before it has no file, and the river stays flat
  const cutFile = sizes['river.bin'] ? 'river.bin' : null;
  if (cutFile) files.push(cutFile);
  // A mural, painted on a tower (campvs.py). Data downloaded before it has no files
  const muralFiles = sizes['mural.json'] && sizes['mural.avif'] ? ['mural.json', 'mural.avif'] : [];
  files.push(...muralFiles);
  const get = await startMap(D, files, progress, sizes);
  const file = async n => unpack(await get(n)),
    free = function () {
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
  R.toneMappingExposure = 1.08;
  const heights = file('terrain.bin'),
    forest = file(treeFile),
    channel = cutFile && file(cutFile).then(openRiver),
    TM = (await heights).head,
    CM = (await forest).head;
  const S = new T.Scene(),
    cam = new T.PerspectiveCamera(26, W / H, 40, 130000);
  // The sun can move: see setSun
  const sun = new T.Vector3(),
    aim = (a, e) => {
      a *= Math.PI / 180;
      e *= Math.PI / 180;
      sun.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
    };
  aim(300, 21);
  // The biases are set for an 8192 map, and grow with the size of a shadow pixel
  const SH = lite ? 2048 : FILM ? 12288 : 8192,
    SB = lite ? 8192 / SH : 1,
    L = new T.DirectionalLight(new T.Color(1, 0.74, 0.48), 4.7);
  const sc = L.shadow.camera;
  sc.left = -3400;
  sc.right = 3400;
  sc.top = 2600;
  sc.bottom = -2600;
  sc.near = 100;
  sc.far = 16000;
  sunShadow(R, L, SH);
  L.shadow.bias = -0.0004 * SB;
  L.shadow.normalBias = 1.2 * SB;
  // Shadows cover about 7 km round the point the camera looks at, and follow it in steps. Close up they cover 1.4 km, five times sharper
  const lit = new T.Vector3(1e9, 0, 0);
  let near = false;
  const light = (x, z, force, close = false) => {
    const st = close ? 100 : 400,
      X = Math.round(x / st) * st,
      Z = Math.round(z / st) * st;
    if (FILM) {
      sc.left = -3400 * FILM;
      sc.right = 3400 * FILM;
      sc.top = 2600 * FILM;
      sc.bottom = -2600 * FILM;
      sc.updateProjectionMatrix();
      L.shadow.normalBias = 0.8 * FILM;
      L.shadow.bias = -0.0002 * FILM;
      lit.set(x, 0, z);
      L.target.position.set(x, 650, z);
      L.position.copy(L.target.position).addScaledVector(sun, 8000);
      R.shadowMap.needsUpdate = true;
      return;
    }
    if (!force && close === near && Math.hypot(x - lit.x, z - lit.z) < st * 1.25) return;
    if (close !== near) {
      near = close;
      const k = close ? 0.2 : 1;
      sc.left = -3400 * k;
      sc.right = 3400 * k;
      sc.top = 2600 * k;
      sc.bottom = -2600 * k;
      sc.updateProjectionMatrix();
      L.shadow.normalBias = (close ? 0.12 : 1.2) * SB;
      L.shadow.bias = (close ? -0.000015 : -0.0004) * SB;
    }
    lit.set(X, 0, Z);
    L.target.position.set(X, 650, Z);
    L.position.copy(L.target.position).addScaledVector(sun, 8000);
    R.shadowMap.needsUpdate = true;
  };
  light(400, -200, true);
  S.add(L, L.target, new T.HemisphereLight(new T.Color(0.4, 0.6, 1), new T.Color(0.32, 0.27, 0.23), 1.0));
  // What the glass reflects: one capture by Costanera, one downtown
  const rt = n =>
      new T.WebGLCubeRenderTarget(n, {
        type: T.HalfFloatType,
        generateMipmaps: true,
        minFilter: T.LinearMipmapLinearFilter,
      }),
    cubeRT = lite ? [rt(512), rt(256)] : [rt(2048), rt(1024)],
    probes = [new T.Vector3(-75, 800, 60), new T.Vector3(-4390, 665, 2840)];
  const blank = new T.CubeTexture();
  const U = {
    uSun: { value: sun },
    uEnv: { value: blank },
    uEnv2: { value: blank },
    uEnvOn: { value: 0 },
    uSat: { value: 1.25 },
    uProbe: { value: probes[0] },
    uProbe2: { value: probes[1] },
  };
  const SKY = `vec3 skyc(vec3 r){float h=max(r.y,0.);vec3 c=mix(vec3(.38,.56,.86),vec3(.03,.13,.48),1.-exp(-h*7.5));c=mix(c,vec3(1.,.62,.42),.26*exp(-h*13.));
 float s=pow(max(dot(normalize(r.xz+1e-5),normalize(uSun.xz)),0.),3.);c=mix(c,vec3(1.5,.92,.52),.62*s*exp(-h*4.5));float d=max(dot(r,uSun),0.);return c+vec3(1.6,1.,.55)*pow(d,40.)*.8;}
 vec3 grade(vec3 c,float s){float l=dot(c,vec3(.25,.62,.13));return max(mix(vec3(l),c,s),0.);}`;
  const HAZE = `vec3 rd=normalize(vW-cameraPosition);float ds=length(vW-cameraPosition);
 float hh=(vW.y+cameraPosition.y)*.5-600.;float od=ds*(6.0e-6+2.6e-5*exp(-max(hh,0.)/330.));float f=1.-exp(-od);
 float sg=pow(max(dot(rd,uSun),0.),4.);vec3 hz=mix(vec3(.30,.44,.70),vec3(.90,.62,.42),.16+.5*sg);gl_FragColor.rgb=grade(mix(gl_FragColor.rgb,hz,f),mix(1.,uSat,SATK));`;
  let pid = 0;
  const patch = (m, { v = '', vm = '', f = '', col = '', nor = '', em = '', sat = '1.' } = {}, extra = {}) => {
    const key = 'p' + ++pid;
    m.customProgramCacheKey = () => key;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, extra);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;' + v).replace(
        '#include <project_vertex>',
        `#include <project_vertex>
 vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvW=(modelMatrix*wq).xyz;` + vm,
      );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vW;uniform vec3 uSun,uProbe,uProbe2;uniform float uSat,uEnvOn;uniform samplerCube uEnv,uEnv2;' +
            SKY +
            f,
        )
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + col)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + nor)
        .replace('#include <opaque_fragment>', em + '\n#include <opaque_fragment>\n' + HAZE.replace('SATK', sat));
    };
    return m;
  };
  const aniso = R.capabilities.getMaxAnisotropy(),
    most = R.capabilities.maxTextureSize;
  const slots = {}; // where each image is used, to change it for the full one
  const dress = (t, srgb, format) => {
    if (format) t.format = format; // one or two channels instead of four
    t.flipY = false;
    t.generateMipmaps = true;
    t.magFilter = T.LinearFilter; // not the default of DataTexture
    t.minFilter = T.LinearMipmapLinearFilter;
    t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
    t.anisotropy = Math.min(16, aniso);
    t.needsUpdate = true;
    return t;
  };
  const tex = async (n, srgb, format) => {
    const im = await picture(await get(n + sfx + '.avif'), most),
      t = dress(new T.Texture(im), srgb, format);
    t.onUpdate = () => {
      im.close();
      t.onUpdate = null;
    };
    slots[n] = { srgb, format, old: t };
    return t;
  };
  // Fine noise for the streets and yards: 3 m cells, repeated
  const grain = (() => {
    const n = 512,
      a = new Uint8Array(n * n);
    let v = 7;
    for (let i = 0; i < a.length; i++) {
      v = (Math.imul(v, 1664525) + 1013904223) >>> 0;
      a[i] = 108 + ((v >>> 16) % 40);
    }
    const t = new T.DataTexture(a, n, n, T.RedFormat);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.magFilter = T.LinearFilter;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = Math.min(16, aniso);
    t.needsUpdate = true;
    return t;
  })();
  const lanes = await createLanes(R, { lite }),
    PAINT = lanes
      ? `uniform sampler2D uPaint,uPaint4;uniform vec3 uAt,uAt4;
 float paint(vec2 p){vec2 a=(p-uAt.xy)/uAt.z,b=(p-uAt4.xy)/uAt4.z;float i=smoothstep(.5,.46,max(abs(a.x),abs(a.y))),j=smoothstep(.5,.4,max(abs(b.x),abs(b.y)));
 float m=texture2D(uPaint,a+.5).r,n=texture2D(uPaint4,b+.5).r;return mix(n*j,m,i);}`
      : 'float paint(vec2 p){return 0.;}';
  let ground;
  const field = {},
    land = [];
  // Height of the ground as drawn, on its triangles. Only for the near ground
  let drape;
  async function terrain(k, z, skip, cut) {
    const { rows, cols, e0, n0, step: st } = TM[k];
    field[k] = (x, y) => {
      const c = (x - e0) / st,
        r = (n0 + y) / st,
        i = Math.floor(r),
        j = Math.floor(c),
        a = c - j,
        b = r - i,
        q = i * cols + j;
      return i < 0 || j < 0 || i >= rows - 1 || j >= cols - 1
        ? null
        : (z[q] * (1 - a) + z[q + 1] * a) * (1 - b) + (z[q + cols] * (1 - a) + z[q + cols + 1] * a) * b;
    };
    // The mesh takes every k-th point: 2 on phones. Heights for the camera and the labels still use all of them
    const K = lite ? 2 : 1,
      R0 = Math.floor((rows - 1) / K) + 1,
      C0 = Math.floor((cols - 1) / K) + 1,
      NV = R0 * C0 + (cut ? cut.X.length : 0),
      p = new Float32Array(NV * 3),
      uv = new Float32Array(NV * 2);
    // The near mesh drops the river squares. The far mesh leaves room for the near one.
    let squares = (R0 - 1) * (C0 - 1) - (cut ? cut.L.length : 0);
    if (skip)
      for (let r = 0; r < R0 - 1; r++)
        for (let c = 0; c < C0 - 1; c++) if (skip(e0 + c * K * st, r * K * st - n0, -400)) squares--;
    const I = new Uint32Array(6 * squares + (cut ? cut.I.length : 0));
    let gone = 0,
      next = 0;
    for (let r = 0, i = 0; r < R0; r++)
      for (let c = 0; c < C0; c++, i++) {
        const x = e0 + c * K * st,
          y = -(n0 - r * K * st);
        p[i * 3] = x;
        p[i * 3 + 1] = z[r * K * cols + c * K] - (skip && skip(x, y, -150) ? 40 : 0);
        p[i * 3 + 2] = y;
        uv[i * 2] = (c * K + 0.25) / cols;
        uv[i * 2 + 1] = 1 - (r * K + 0.25) / rows;
        if (cut && cut.L[gone] === i) gone++;
        else if (r < R0 - 1 && c < C0 - 1 && !(skip && skip(x, y, -400))) {
          I[next++] = i;
          I[next++] = i + C0;
          I[next++] = i + 1;
          I[next++] = i + 1;
          I[next++] = i + C0;
          I[next++] = i + C0 + 1;
        }
      }
    if (cut) {
      const W = K * st;
      drape = (x, y) => {
        const u = (x - e0) / W,
          v = (n0 + y) / W,
          j = Math.min(C0 - 2, Math.floor(u)),
          i = Math.min(R0 - 2, Math.floor(v)),
          a = u - j,
          b = v - i,
          h = (r, c) => z[r * K * cols + c * K];
        return a + b < 1
          ? h(i, j) + a * (h(i, j + 1) - h(i, j)) + b * (h(i + 1, j) - h(i, j))
          : h(i + 1, j + 1) + (1 - a) * (h(i + 1, j) - h(i + 1, j + 1)) + (1 - b) * (h(i, j + 1) - h(i + 1, j + 1));
      };
      // What is left of the squares along the river, after those of the grid
      for (let i = 0, o = R0 * C0; i < cut.X.length; i++, o++) {
        const x = e0 + cut.X[i] / 100,
          y = cut.Z[i] / 100 - n0;
        p.set([x, drape(x, y), y], o * 3);
        uv.set([(cut.X[i] / 100 / st + 0.25) / cols, 1 - (cut.Z[i] / 100 / st + 0.25) / rows], o * 2);
      }
      for (const i of cut.I) I[next++] = R0 * C0 + i;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.setAttribute('normal', new T.BufferAttribute(new Int8Array(NV * 3).fill(127), 3, true));
    g.setIndex(new T.BufferAttribute(I, 1));
    const nr = k == 'near',
      [map, ne, nn, city, roads] = await Promise.all([
        tex(k, true),
        tex(k + '_ne', false, T.RedFormat),
        tex(k + '_nn', false, T.RedFormat),
        nr && tex('city', true),
        nr && tex('roads', false, T.RGFormat),
      ]),
      ex = { uNe: { value: ne }, uNn: { value: nn } };
    if (nr) {
      ex.uCity = { value: city };
      ex.uRoad = { value: roads };
      Object.assign(ex, lanes?.U);
      ex.uGrain = { value: grain };
    }
    g.computeBoundingSphere();
    for (const n in g.attributes) g.attributes[n].onUpload(free);
    g.index.onUpload(free);
    const m = patch(
      new T.MeshLambertMaterial({ map }),
      {
        f: 'uniform sampler2D uNe,uNn;' + (nr ? 'uniform sampler2D uCity,uGrain,uRoad;' + PAINT : ''),
        nor: 'vec3 tn;tn.x=texture2D(uNe,vMapUv).r*2.-1.;tn.y=texture2D(uNn,vMapUv).r*2.-1.;tn.z=sqrt(max(0.,1.-dot(tn.xy,tn.xy)));normal=normalize((viewMatrix*vec4(tn.x,tn.z,-tn.y,0.)).xyz);',
        col: nr
          ? `${trench} vec2 cu=vec2((vW.x-(${CM.city[0]}.))/${CM.city[1] - CM.city[0]}.,(-vW.z-(${CM.city[2]}.))/${CM.city[3] - CM.city[2]}.);vec2 ed=smoothstep(vec2(0.),vec2(.03),cu)*smoothstep(vec2(0.),vec2(.03),1.-cu);
 vec3 cg=texture2D(uCity,cu).rgb;
 // Metres to the edge of the roadway and of the pavement (prep_roads.py), and the metres one pixel covers
 vec2 rw=texture2D(uRoad,cu).rg*14.-6.;float px=max(length(dFdx(vW.xz)),length(dFdy(vW.xz)));vec2 sw=max(vec2(.3),min(fwidth(rw)*.8,vec2(5.))+px*.12);
 vec2 on=clamp(.5-rw/sw,0.,1.);cg=mix(cg,vec3(.27,.25,.225),on.y);cg=mix(cg,mix(vec3(.082,.081,.084),vec3(.062,.063,.069),smoothstep(-2.8,-4.2,rw.x)),on.x);
 cg=mix(cg,vec3(.5),paint(vW.xz)*on.x*.8);
 diffuseColor.rgb=mix(diffuseColor.rgb,cg*pow(texture2D(uGrain,vW.xz/1536.).r*1.9922,2.2),ed.x*ed.y);float gm=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb,gm*vec3(1.12,1.,.72),.55*smoothstep(690.,850.,vW.y)*(1.-smoothstep(1500.,2000.,vW.y)));`
          : '',
        sat: '(1.-.75*smoothstep(900.,1500.,vW.y))',
      },
      ex,
    );
    const o = new T.Mesh(g, m);
    o.receiveShadow = true;
    o.frustumCulled = false;
    S.add(o);
    land.push(g);
    slots[k].set = t => (m.map = t);
    slots[k + '_ne'].set = t => (ex.uNe.value = t);
    slots[k + '_nn'].set = t => (ex.uNn.value = t);
    if (nr) {
      slots.city.set = t => (ex.uCity.value = t);
      slots.roads.set = t => (ex.uRoad.value = t);
    }
    if (nr)
      ground = (x, y) => {
        const c = Math.round((x - e0) / st),
          r = Math.round((n0 + y) / st);
        return r < 0 || c < 0 || r >= rows || c >= cols ? 600 : z[r * cols + c];
      };
  }
  const q = TM.near,
    nb = [q.e0, -q.n0, q.e0 + (q.cols - 1) * q.step, -q.n0 + (q.rows - 1) * q.step],
    inside = (x, y, m) => x > nb[0] - m && x < nb[2] + m && y > nb[1] - m && y < nb[3] + m;
  // One job per map tile, from a file of outlines
  const outlines = ({ head, r }) => {
    const BT = head.tiles,
      sum = k => BT.reduce((a, t) => a + t[k], 0),
      nb = sum(0),
      nr = sum(1),
      np = sum(2);
    const B = { n: r.raw(nb, 2), z: r.diff(nb, 2), h: r.raw(nb, 2), m: r.raw(nb, 2) };
    for (const k of 'krgbu') B[k] = r.raw(nb, 1);
    const ring = r.raw(nr, 2),
      X = r.diff(np, 2),
      Z = r.diff(np, 2);
    let b0 = 0,
      r0 = 0,
      p0 = 0;
    return BT.map(([n, q, p, ox, oz]) => {
      const b = {};
      for (const k in B) b[k] = B[k].slice(b0, b0 + n);
      const j = {
        at: [ox, oz],
        b,
        rings: ring.slice(r0, r0 + q),
        x: X.slice(p0, p0 + p),
        z: Z.slice(p0, p0 + p),
        cut: lite && [150, 4000, ox, oz],
      };
      b0 += n;
      r0 += q;
      p0 += p;
      return j;
    });
  };
  const builder = () => {
    const w = new Worker(new URL('./build.worker.js', import.meta.url), { type: 'module' });
    return {
      build: j =>
        new Promise((done, fail) => {
          w.onmessage = e => done(e.data);
          w.onerror = e => fail(Error('building worker: ' + e.message));
          w.postMessage(j, [j.x.buffer, j.z.buffer, j.rings.buffer]);
        }),
      end: () => w.terminate(),
    };
  };
  let place, rest; // place: adds a finished tile to the scene. rest: the tiles of the second stage
  // Outlines go to workers, which return walls and roofs per map tile. Landmarks arrive as finished meshes
  const buildings = async () => {
    const [plan, hero] = await Promise.all([file(houses), file('heroes.bin')]);
    rest = plan.head[lite ? 'rest_m' : 'rest'];
    // vB.a: 0 roof, .5 masonry wall, .75 glass, 1 landmark glass
    const facade = vm =>
      patch(new T.MeshLambertMaterial({ side: T.DoubleSide }), {
        v: 'attribute vec2 fuv;attribute vec4 bc;varying vec2 vF;varying vec4 vB;varying vec3 vN2;',
        vm: vm + 'vB=bc;vN2=normal;',
        f: `varying vec2 vF;varying vec4 vB;varying vec3 vN2;float h1(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
 vec3 envc(vec3 r){vec3 s=skyc(r);if(uEnvOn<.5)return r.y<0.?vec3(.13,.13,.12):s;
  bool dt=vW.x<-2000.;vec3 d=r;if(r.y<-.004){float t=max(vW.y-(dt?580.:635.),0.)/-r.y;d=vW+r*t-(dt?uProbe2:uProbe);}vec3 e=dt?textureCube(uEnv2,d).rgb:textureCube(uEnv,d).rgb;return min(e,vec3(6.));}`,
        col: `float wall=step(.3,vB.a),gl=step(.62,vB.a),hero=step(.9,vB.a),id=h1(floor(vB.rg*255.+.5)+vB.b*99.);float kind=floor(id*3.);
 vec2 cell=mix(kind<1.?vec2(3.4,3.0):kind<2.?vec2(6.5,3.1):vec2(4.6,2.9),vec2(1.5,4.1),gl);vec2 q=vF/cell,fw=fwidth(q),fr=fract(q);float fade=1.-smoothstep(.35,.9,max(fw.x,fw.y));
 vec2 lo=kind<1.?vec2(.24,.32):kind<2.?vec2(.05,.36):vec2(.15,.20),hi=kind<1.?vec2(.24,.16):kind<2.?vec2(.05,.12):vec2(.15,.10);
 vec2 w2=smoothstep(lo-fw,lo+fw,fr)*smoothstep(hi-fw,hi+fw,1.-fr);float win=w2.x*w2.y,cov=(1.-lo.x-hi.x)*(1.-lo.y-hi.y);win=mix(cov,win,fade)*step(3.,vF.y)*wall*(1.-gl);
 float rn=h1(floor(q));vec3 cc=vB.rgb;
 float slab=kind>1.5?smoothstep(.86-fw.y,.86+fw.y,fr.y)*fade:0.;
 vec3 res=mix(cc*(1.+slab*.35),mix(vec3(.025,.032,.042),vec3(.20,.18,.15),step(.86,rn)*fade),win);
 float vm=1.-smoothstep(.05,.05+fw.x*1.5,min(fr.x,1.-fr.x)),fl=1.-smoothstep(.09,.09+fw.y*1.5,min(fr.y,1.-fr.y));
 float frame=max(mix(.10,vm,fade)*.45,mix(.18,fl,1.-smoothstep(.5,1.2,fw.y)));
 float crown=hero*step(264.,vF.y);if(crown>.5){vec2 a=abs(fract(vF/vec2(2.,2.7))-.5);if(max(a.x,a.y)<.35&&vF.y<298.)discard;}
 vec3 gla=mix(cc,vec3(.20,.22,.24),frame*.5);if(crown>.5)gla=vec3(.42,.45,.48);
 float ao=mix(.5,1.,smoothstep(0.,16.,vF.y));float rf=.92+.10*h1(floor(vW.xz/5.));
 diffuseColor.rgb=mix(cc*rf,mix(res,gla,gl)*ao,wall);`,
        em: `{vec3 V=normalize(cameraPosition-vW),n=normalize(vN2);if(dot(n,V)<0.)n=-n;
 vec3 j=vec3(h1(floor(q)+3.),h1(floor(q)+7.),h1(floor(q)+11.))-.5;vec3 wv=vec3(sin(vW.y*.09+vF.x*.05),sin(vF.x*.13+vW.y*.03),cos(vW.y*.07));
 n=normalize(n+(j*.022*fade+wv*.0012)*gl);vec3 r=reflect(-V,n);float c5=pow(1.-max(dot(V,n),0.),5.);
 float F0=mix(mix(.05,.30,gl),.56,hero),F=F0+(1.-F0)*c5;float msk=mix(win,1.-frame*.62,gl)*(1.-crown*.75)*wall;
 vec3 e=envc(r)*mix(vec3(1.),vec3(.90,1.05,1.18),gl)*(1.+(rn-.5)*.22*fade*gl);
 float shp=pow(max(dot(r,uSun),0.),500.);outgoingLight=outgoingLight*(1.-F*msk)+msk*(F*e+vec3(1.,.74,.45)*shp*7.*F);}`,
      });
    const add = (m, P, N, U, C, I, lo, hi) => {
      const g = new T.BufferGeometry(),
        at = (n, A, k, z) => g.setAttribute(n, new T.BufferAttribute(A, k, z).onUpload(free));
      at('position', P, P instanceof Uint16Array ? 4 : 3);
      at('normal', N, 4, true);
      at('fuv', U, 2);
      at('bc', C, 4, true);
      g.setIndex(new T.BufferAttribute(I, 1).onUpload(free));
      const c = new T.Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2);
      g.boundingSphere = new T.Sphere(c, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2);
      const o = new T.Mesh(g, m);
      o.castShadow = o.receiveShadow = true;
      S.add(o);
      return o;
    };
    const m1 = facade('vF=fuv;'),
      m2 = facade('vF=vec2(fuv.x*.02,fuv.y*.02-4.);'),
      h = hero.r;
    for (const [nv, ni] of hero.head.meshes) {
      const p = [0, 1, 2].map(() => h.diff(nv, 3)),
        n = [0, 1, 2].map(() => h.raw(nv, 1)),
        u = [0, 1].map(() => h.diff(nv, 3)),
        c = [0, 1, 2, 3].map(() => h.raw(nv, 1)),
        I = new Uint32Array(h.diff(ni, 3)),
        P = new Float32Array(nv * 3),
        N = new Int8Array(nv * 4),
        U = new Float32Array(nv * 2),
        C = new Uint8Array(nv * 4),
        lo = [1e9, 1e9, 1e9],
        hi = [-1e9, -1e9, -1e9];
      for (let i = 0; i < nv; i++) {
        for (let k = 0; k < 3; k++) {
          const v = (P[i * 3 + k] = p[k][i] / 500);
          lo[k] = Math.min(lo[k], v);
          hi[k] = Math.max(hi[k], v);
          N[i * 4 + k] = n[k][i];
        }
        U[i * 2] = u[0][i] / 100;
        U[i * 2 + 1] = u[1][i] / 100;
        for (let k = 0; k < 4; k++) C[i * 4 + k] = c[k][i];
      }
      add(m1, P, N, U, C, I, lo, hi);
    }
    place = (d, [ox, oz]) => {
      const o = add(m2, d.P, d.N, d.U, d.C, d.I, d.lo, d.hi);
      o.scale.setScalar(0.05);
      o.position.set(ox, 400, oz);
    };
    const jobs = outlines(plan).sort((a, b) => b.x.length - a.x.length),
      count = jobs.length,
      crew = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
    let built = 0;
    await Promise.all(
      Array.from({ length: crew }, async () => {
        const w = builder();
        for (let j; (j = jobs.shift()); ) {
          j.detail = !!towers;
          const result = await w.build(j);
          place(result, j.at);
          if (towers) towers.push(...result.towers);
          progress(0.6 + 0.35 * (++built / count), 'Construyendo la ciudad…');
        }
        w.end();
      }),
    );
  };
  // The river: walls and banks, bed, water and bridges, made by river.py. s, t: metres along the river and across it, or up from the water on the walls
  const river = ({ X, Y, Z, A, C, S: along, U, I }) => {
    const n = X.length,
      { e0, n0 } = TM.near,
      P = new Float32Array(n * 3),
      N = new Float32Array(n * 3),
      Q = new Int8Array(n * 4),
      B = new Uint8Array(n * 4),
      F = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const x = e0 + X[i] / 100,
        z = Z[i] / 100 - n0;
      P.set([x, Y[i] / 100 + (A[i] & 128 ? drape(x, z) : 0), z], i * 3);
      B.set([C[0][i], C[1][i], C[2][i], (A[i] & 127) * 32], i * 4);
      F.set([along[i] / 10, U[i] / 10], i * 2);
    }
    for (let k = 0; k < I.length; k += 3) {
      const [a, b, c] = [I[k] * 3, I[k + 1] * 3, I[k + 2] * 3],
        u = [0, 1, 2].map(j => P[b + j] - P[a + j]),
        v = [0, 1, 2].map(j => P[c + j] - P[a + j]),
        m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      for (const o of [a, b, c]) for (let j = 0; j < 3; j++) N[o + j] += m[j];
    }
    for (let i = 0; i < n; i++) {
      const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1;
      for (let j = 0; j < 3; j++) Q[i * 4 + j] = Math.round((N[i * 3 + j] / l) * 127);
    }
    const g = new T.BufferGeometry(),
      at = (k, a, s, u) => g.setAttribute(k, new T.BufferAttribute(a, s, u).onUpload(free));
    at('position', P, 3);
    at('normal', Q, 4, true);
    at('rc', B, 4, true);
    at('fuv', F, 2);
    g.setIndex(new T.BufferAttribute(I, 1).onUpload(free));
    g.computeBoundingSphere();
    const m = patch(new T.MeshLambertMaterial({ side: T.DoubleSide }), {
      v: 'attribute vec4 rc;attribute vec2 fuv;varying vec4 vR;varying vec2 vF;',
      vm: 'vR=rc;vF=fuv;',
      f: `varying vec4 vR;varying vec2 vF;float h1(vec2 p){p=mod(p,vec2(991.,997.));return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
 float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);return mix(.5,a,1.-smoothstep(.4,1.2,max(fwidth(p.x),fwidth(p.y))));}
 float kd,wn,wf;`,
      // 1 stone wall, 2 water, 3 gravel, 4 bank with plants, 5 path
      col: `kd=floor(vR.a*7.97+.5);wn=0.;wf=0.;vec3 k=vR.rgb;
 if(kd==1.){vec2 b=vec2(vF.x/1.3,vF.y/.62);b.x+=.5*mod(floor(b.y),2.);vec2 fw=fwidth(b),fb=abs(fract(b)-.5);float sharp=1.-smoothstep(.3,.9,max(fw.x,fw.y));
  k*=1.+sharp*(.5*(h1(floor(b))-.5)-.35*smoothstep(.40,.48,max(fb.x,fb.y)));k*=.75+.5*vn(vec2(vF.x*.09,vF.y*.12));
  k=mix(k,vec3(.05,.075,.028),smoothstep(.56,.70,vn(vec2(vF.x*.07,7.))+.09*(vF.y-3.)+.25*(vn(vF*.8)-.5)));k*=mix(.42,1.,smoothstep(-.4,4.2,vF.y));}
 else if(kd==2.){vec2 q=vF;q.y+=1.6*(vn(q*vec2(.05,.11))-.5);float a=vn(q*vec2(.045,.42)),b=vn(q*vec2(.22,.85)+17.),c=vn(q*vec2(.8,1.9)+31.),e=vn(q*vec2(2.1,3.7)+5.);wn=a*.34+b*.28+c*.22+e*.16;wn=clamp((wn-.5)*1.5+.5,0.,1.);
  float town=smoothstep(-5200.,-5000.,vW.x)*(1.-smoothstep(-50.,150.,vW.x)),d=mod(vF.x+3.*vn(vec2(vF.y*.25,floor(vF.x/62.))),62.);
  wf=town*(exp(-d*.30)*.75*(.45+.9*c))+.62*smoothstep(.60,.92,wn);k*=.60+.34*wn;k=mix(k,vec3(.42,.38,.31),clamp(wf,0.,.7));}
 else if(kd==3.)k*=.60+.55*vn(vW.xz*.16)+.45*vn(vW.xz*.9);
 else if(kd==4.){float g=vn(vW.xz*.13)*.6+vn(vW.xz*.6)*.4;k=mix(vec3(.19,.155,.10),vec3(.055,.085,.028),smoothstep(.32,.62,g))*(.7+.6*vn(vW.xz*1.1));k*=mix(.6,1.,smoothstep(0.,3.,vF.y));}
 else if(kd==5.)k*=.85+.3*vn(vW.xz*.5);
 diffuseColor.rgb=k;`,
      nor: `if(kd==2.){vec3 g=vec3(vn(vF*vec2(.5,1.2)+3.)-.5,3.2,vn(vF*vec2(.6,1.5)+40.)-.5);normal=normalize((viewMatrix*vec4(g,0.)).xyz);}`,
      em: `if(kd==2.){vec3 V=normalize(cameraPosition-vW),n=normalize(vec3((wn-.5)*.30,1.,(vn(vF*vec2(.3,1.1)+9.)-.5)*.30));vec3 r=reflect(-V,n);r.y=abs(r.y);
 float F=(.05+.5*pow(1.-max(dot(V,n),0.),5.))*(1.-.8*clamp(wf,0.,1.));vec3 e=min(skyc(r),vec3(1.2));outgoingLight=outgoingLight*(1.-F)+F*mix(vec3(dot(e,vec3(.3,.6,.1))),e,.45);}`,
    });
    const o = new T.Mesh(g, m);
    o.castShadow = o.receiveShadow = true;
    S.add(o);
  };
  const tiles = [];
  let plantTile;
  const trees = async () => {
    const geo = det => {
      const g = new T.IcosahedronGeometry(1, det),
        p = g.attributes.position,
        q = g.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i),
          k = det ? 0.8 + 0.32 * Math.abs(Math.sin(x * 7.1 + y * 3.3) * Math.cos(z * 6.3 - y * 4.7)) : 1;
        p.setXYZ(i, x * k, y * k, z * k);
        q.setXYZ(i, x, y, z);
      }
      return g;
    };
    const G = [geo(0), vegetation ? openCrown(T, 1.08) : geo(1)],
      mt = [
        patch(new T.MeshLambertMaterial(), {}),
        patch(new T.MeshLambertMaterial(), {
          nor: 'vec3 lq=floor(vW*1.1);vec3 ln=fract(sin(vec3(dot(lq,vec3(12.9,78.2,37.7)),dot(lq,vec3(39.3,11.1,83.1)),dot(lq,vec3(73.1,52.2,9.1))))*43758.5)-.5;normal=normalize(normal+ln*.9);',
        }),
      ];
    const M = new T.Matrix4(),
      C = new T.Color(),
      s3 = new T.Vector3();

    plantTile = (n, x0, z0, start, tx, tz, ts) => {
      const t = new Float32Array(n * 4);
      {
        const { e0, n0, step: st } = TM.near;
        for (let i = 0; i < n; i++) {
          const x = x0 + tx[i] / 4,
            z = z0 + tz[i] / 4,
            fx = (x - e0) / st,
            fz = (n0 + z) / st,
            a = fx - Math.floor(fx),
            b = fz - Math.floor(fz),
            g = (u, v) => ground(e0 + (Math.floor(fx) + u) * st, (Math.floor(fz) + v) * st - n0);
          t[i * 4] = x;
          t[i * 4 + 1] = (g(0, 0) * (1 - a) + g(1, 0) * a) * (1 - b) + (g(0, 1) * (1 - a) + g(1, 1) * a) * b;
          t[i * 4 + 2] = z;
          t[i * 4 + 3] = 3 + ts[i] / 5;
        }
      }
      const lo = new T.InstancedMesh(G[0], mt[0], n),
        box = new T.Box3();
      for (let j = 0; j < n; j++) {
        const i = start + j,
          s = overRoad(t[j * 4], t[j * 4 + 2]) ? 0 : t[j * 4 + 3],
          r = Math.sin(i * 91.7) * 0.5 + 0.5,
          b = Math.sin(i * 37.3) > 0.9,
          pop = Math.sin(i * 17.9) > 0.93;
        M.makeRotationY(i);
        M.scale(s3.set(s * (pop ? 0.32 : 0.66), s * (pop ? 1.25 : 0.72), s * (pop ? 0.32 : 0.66)));
        s3.set(t[j * 4], t[j * 4 + 1] + s * (pop ? 1.1 : 0.6), t[j * 4 + 2]);
        box.expandByPoint(s3);
        M.setPosition(s3);
        lo.setMatrixAt(j, M);
        vegetation && !b
          ? leaves(C, mediterranean, t[j * 4], t[j * 4 + 2], r)
          : b
            ? C.setRGB(0.13 + 0.05 * r, 0.095 + 0.03 * r, 0.045)
            : C.setRGB(0.035 + 0.055 * r, 0.085 + 0.05 * r, 0.022 + 0.012 * r);
        lo.setColorAt(j, C);
      }
      const hi = new T.InstancedMesh(G[1], mt[1], 0);
      hi.count = n;
      hi.instanceMatrix = lo.instanceMatrix;
      hi.instanceColor = lo.instanceColor;
      const bs = box.getBoundingSphere(new T.Sphere());
      bs.radius += 12;
      for (const o of [lo, hi]) {
        o.boundingSphere = bs;
        o.castShadow = o.receiveShadow = true;
        S.add(o);
      }
      hi.visible = false;
      tiles.push({ lo, hi, c: bs.center, r: bs.radius });
    };
    for (const job of treeJobs(await forest, plantTile)) job.apply();
  };
  const mural = async () => {
    const [j, b] = await Promise.all(muralFiles.map(get)),
      { pos, uv, idx, normal } = JSON.parse(await j.text()),
      map = new T.Texture(
        await createImageBitmap(b, {
          imageOrientation: 'flipY',
          premultiplyAlpha: 'none',
          colorSpaceConversion: 'none',
        }),
      );
    map.flipY = false;
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = Math.min(16, aniso);
    map.needsUpdate = true;
    const g = new T.BufferGeometry(),
      at = (k, a, n) => g.setAttribute(k, new T.Float32BufferAttribute(a.flat(), n));
    at('position', pos, 3);
    at('uv', uv, 2);
    at(
      'normal',
      pos.map(() => normal),
      3,
    );
    g.setIndex(idx);
    // Toned down: the photos already carry the light of the day
    const m = new T.MeshLambertMaterial({ map, side: T.DoubleSide });
    m.color.setScalar(0.62);
    const o = new T.Mesh(g, patch(m));
    o.receiveShadow = true;
    S.add(o);
  };
  {
    const { r } = await heights,
      z = {};
    for (const k in TM) z[k] = r.grid(TM[k].rows, TM[k].cols, TM[k].unit);
    const cut = await channel,
      near = terrain('near', z.near, null, cut?.cut[lite ? 1 : 0]);
    await Promise.all([
      near,
      terrain('far', z.far, inside),
      buildings(),
      near.then(trees),
      near.then(() => central(T, S, patch, drape ?? ground)),
      cut && near.then(() => river(cut)),
      muralFiles.length && mural(),
    ]);
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(110000, 64, 48),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: U,
      vertexShader:
        'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec3 d;uniform vec3 uSun;uniform float uSat;' +
        SKY +
        'void main(){gl_FragColor=vec4(grade(skyc(normalize(d)),mix(1.,uSat,.5)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;}',
    }),
  );
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  S.add(sky);
  // Capture the surroundings for the glass to reflect
  const capture = () => {
    const sat = U.uSat.value;
    U.uSat.value = 1;
    U.uEnv.value = U.uEnv2.value = blank;
    U.uEnvOn.value = 0;
    cubeRT.forEach((c, i) => {
      light(probes[i].x - 600, probes[i].z + 300, true);
      const cc = new T.CubeCamera(5, 130000, c);
      cc.position.copy(probes[i]);
      sky.position.copy(probes[i]);
      S.add(cc);
      cc.update(R, S);
      S.remove(cc);
    });
    U.uSat.value = sat;
    U.uEnv.value = cubeRT[0].texture;
    U.uEnv2.value = cubeRT[1].texture;
    U.uEnvOn.value = 1;
    lit.x = 1e9;
  };
  progress(0.97, 'Preparando los reflejos…');
  capture();
  // Thin fins receive light, but don't refresh the large city shadow map for every tile.
  // Worker completion order varies. Keep the reference height of each detail tile stable.
  towers?.sort((a, b) => a.points[0][0] - b.points[0][0] || a.points[0][1] - b.points[0][1]);
  const detail = towers
    ? sectors({
        T,
        S,
        cam,
        lite,
        houses: towers,
        workerURL: new URL('./detail.worker.js', import.meta.url),
        material: patch(new T.MeshLambertMaterial()),
        limit: (lite ? 6 : 16) * 1e6,
        batchSize: 3,
        cell: 150,
        castShadow: false,
        invalidate: () => {},
      })
    : null;
  const setSun = (a, e) => {
    aim(a, e);
    capture();
  };
  const spot = new T.Vector3(); // what the camera looks at
  const shot = (p, t, fov, target) => {
    cam.position.set(...p);
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.lookAt(...t);
    spot.set(...t);
    cam.updateMatrixWorld();
    detail?.update(target);
    sky.position.copy(cam.position);
    const d = Math.hypot(t[0] - p[0], t[2] - p[2]),
      k = Math.min(d, 2600) / (d || 1);
    if (FILM) FILM = Math.min(1, Math.max(0.3, d / 1500));
    light(p[0] + (t[0] - p[0]) * k, p[2] + (t[2] - p[2]) * k, false, d < 290);
    for (const o of tiles) {
      const near = o.c.distanceTo(cam.position) - o.r < (FILM ? 5000 : 1500);
      o.hi.visible = near;
      o.lo.visible = !near;
    }
    lanes?.update(p, t, p[1] - height(p[0], p[2]));
    R.render(S, cam);
  };
  // Second stage. Downloads a few files at a time, the nearest to the camera first, and puts them in the scene one small piece per frame
  let left = [],
    busy = 0,
    done = !staged,
    stale = false, // new buildings have no shadow yet
    shaded = 0,
    crew,
    opener;
  const ready = [];
  // Runs f in one of the next frames, for about 4 ms per frame
  const frame = f =>
    new Promise((ok, no) =>
      ready.push(() => {
        try {
          ok(f());
        } catch (e) {
          no(e);
        }
      }),
    );
  const again = async f => {
    for (let k = 1; ; k++)
      try {
        const q = await fetch(D + f);
        if (!q.ok) throw Error(`${f}: ${q.status}`);
        return await q.blob();
      } catch (e) {
        if (k > 5) throw e;
        await new Promise(r => setTimeout(r, 2000 * k));
      }
  };
  if (staged) {
    crew = builder();
    opener = new Worker(new URL('./picture.worker.js', import.meta.url), { type: 'module' });
    // Runs one at a time: tiles in their worker, and images in theirs, because several open at once take too much memory
    const queue = () => {
      let last = Promise.resolve();
      return f => (last = last.catch(() => {}).then(f));
    };
    const worker = queue(),
      single = queue();
    left = rest.map(([id, x, z]) => ({
      x,
      z,
      load: async () => {
        const [j] = outlines(await unpack(await again(`${lite ? 'rest-m' : 'rest'}/${id}.bin`))),
          d = await worker(() => crew.build(j));
        await frame(() => {
          place(d, j.at);
          if (Math.hypot(x - lit.x, z - lit.z) < 6000) stale = true;
        });
      },
    }));
    for (const [name, x, z] of CM.rest ?? [])
      left.push({
        x,
        z,
        load: async () => {
          const jobs = treeJobs(await unpack(await again(name)), plantTile);
          for (const job of jobs)
            await frame(() => {
              job.apply();
              stale = true;
            });
        },
      });
    // The error may come before the first question
    let broken, stop;
    opener.onerror = e => {
      broken = Error('picture worker: ' + e.message);
      stop?.(broken);
    };
    const ask = d =>
      new Promise((ok, no) => {
        if (broken) return no(broken);
        stop = no;
        opener.onmessage = ({ data: a }) => (a.error ? no(Error(a.error)) : ok(a));
        opener.postMessage(d);
      });
    const swap = async (n, b) => {
      const { srgb, format, old, set } = slots[n];
      let t;
      try {
        const { w, h } = await ask({ b, most, area: 2 ** (lite ? 19 : 20) });
        t = dress(new T.DataTexture(null, w, h), srgb, format);
        // Only the room for it. The strips fill it, about one million points at a time, or half on phones
        t.source.dataReady = false;
        await frame(() => R.initTexture(t));
        for (let end = false; !end; ) {
          const { s, y, last } = await ask({});
          await frame(() => {
            t.mipmapsAutoUpdate = last; // smaller sizes once, with the last strip
            R.copyTextureToTexture(new T.Texture(s), t, null, new T.Vector2(0, y));
            s.close();
          });
          end = last;
        }
      } catch (e) {
        // A browser that cannot do this in a worker: here, with a slow frame
        console.warn(e);
        t?.dispose();
        const im = await picture(b, most);
        t = dress(new T.Texture(im), srgb, format);
        await frame(() => R.initTexture(t));
        im.close();
      }
      await frame(() => {
        set(t);
        old.dispose();
      });
    };
    // far: they wait for the tiles nearer than this, in metres
    const far = {
      city: 2500,
      roads: 2500,
      near: 3000,
      near_ne: 4000,
      near_nn: 4000,
      far: 6000,
      far_ne: 6000,
      far_nn: 6000,
    };
    for (const n of images)
      left.push({
        far: far[n],
        load: async () => {
          const b = await again(n + full + '.avif');
          await single(() => swap(n, b));
        },
      });
  }
  // Once per frame. to: where the camera is going. calm: nothing moves, so a slow frame does not show. True if the picture has changed
  const step = (to, calm) => {
    if (done) return false;
    const at = to ? [to] : [cam.position, spot],
      k = j => j.far ?? Math.min(...at.map(p => Math.hypot(j.x - p.x, j.z - p.z)));
    while (busy < 4 && left.length) {
      const j = left.reduce((a, b) => (k(b) < k(a) ? b : a));
      left.splice(left.indexOf(j), 1);
      busy++;
      // After a failure the scene stays as it was there
      j.load()
        .catch(console.error)
        .finally(() => busy--);
    }
    if (ready.length) {
      const t = performance.now();
      do ready.shift()();
      while (ready.length && performance.now() - t < 4);
      // Shadows are slow to draw: at most twice a second
      if (stale && t - shaded > 500) {
        R.shadowMap.needsUpdate = true;
        stale = false;
        shaded = t;
      }
      return true;
    }
    if (busy || left.length || !calm) return false;
    if (stale) R.shadowMap.needsUpdate = true;
    crew.end();
    opener.terminate();
    capture();
    return (done = true);
  };
  const resize = (w, h) => {
    R.setSize(w, h, false);
    cam.aspect = w / h;
  };
  // Terrain height anywhere, and whether hills hide a point from the camera
  const height = (x, z) => field.near(x, z) ?? field.far(x, z) ?? 0;
  const seen = (x, y, z) => {
    const p = cam.position,
      d = Math.hypot(x - p.x, z - p.z),
      e = Math.max(0.9, 1 - 700 / d);
    for (let i = 1; i <= 220; i++) {
      const t = e * (i / 220) ** 1.5;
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
    land,
    lanes,
    step,
    detail,
    get done() {
      return done;
    },
    saturation: v => {
      U.uSat.value = v;
    },
  };
}
