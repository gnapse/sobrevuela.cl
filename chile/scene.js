import { mapSizes } from '../portada/mapas.js';
// Chile on a curved Earth, in kilometres. The camera sits at the origin and the ground moves round it, which keeps small numbers near the camera.
import * as T from 'three';
import { R, RAD, point, axes, latlon, heights, patch, sampler } from './geo.mjs';
const D = 'data/web/',
  NEAR = 850,
  // fine tiles load within this distance (km), and go 400 km beyond it
  ISLE = 500, // the islands load within this distance (km)
  ROWS = 256; // rows of a fine image given to the graphics card per frame
// lite: for phones, which have far less graphics memory. At most 14 fine tiles at once instead of 30
export async function createScene(canvas, W, H, progress = () => {}, { lite = false } = {}) {
  const MOST = lite ? 14 : 30,
    BUSY = lite ? 3 : 5;
  const X = await mapSizes(D),
    first = ['wide.avif', 'wide.bin', 'globe.avif'],
    total = first.reduce((a, n) => a + X.sizes[n], 0),
    got = {};
  let bytes = 0;
  const get = async n => {
    const q = await fetch(D + n);
    if (!q.ok) throw Error(`${n}: ${q.status}`);
    const P = [];
    for (const rd = q.body.getReader(); ; ) {
      const { done, value } = await rd.read();
      if (done) break;
      P.push(value);
      bytes += value.length;
      if (first.includes(n)) {
        got[n] = (got[n] || 0) + value.length;
        progress(Math.min(1, Object.values(got).reduce((a, b) => a + b) / total));
      }
    }
    return new Blob(P);
  };
  const G = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: !!globalThis.KEEP,
  });
  G.setPixelRatio(1);
  G.setSize(W, H, false);
  G.toneMapping = T.ACESFilmicToneMapping;
  G.toneMappingExposure = 1.02;
  const S = new T.Scene(),
    cam = new T.PerspectiveCamera(40, W / H, 1, 9000),
    aniso = Math.min(16, G.capabilities.getMaxAnisotropy());
  const U = {
    uC: { value: new T.Vector3() },
    uSun: { value: new T.Vector3(0, 1, 0) },
    uWhite: { value: X.white },
    uGlobe: { value: null },
    uHaze: { value: 9 },
    uGlint: { value: 1 },
    uParks: { value: 0 },
    // The zone of an earthquake, see terremotos.js. uZone: how strongly to paint each place. uZnBox: its west, south, width and height, uZnOn: shown or not
    uZone: { value: null },
    uZnBox: { value: new T.Vector4(0, 0, 1, 1) },
    uZnOn: { value: 0 },
  };
  // Single scattering in an 8 km (air) and 1.2 km (dust) atmosphere. o is the camera, at the origin; uC is the centre of the Earth
  const AIR = `uniform vec3 uC,uSun;uniform float uHaze;const float RE=6371.,TOP=6451.;const vec3 BR=vec3(5.8e-3,13.5e-3,33.1e-3);const float BM=1.2e-3;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec2 hit(vec3 d,float r){float b=dot(d,-uC),c=dot(uC,uC)-r*r,q=b*b-c;if(q<0.)return vec2(1.,-1.);q=sqrt(q);return vec2(-b-q,-b+q);}
// clear: the air over the ground is thinner than real, so that the colours survive
vec3 air(vec3 d,float far,float clear,out vec3 through){vec2 s=hit(d,TOP);through=vec3(1.);float a=max(s.x,0.),b=min(s.y,far);if(b<=a)return vec3(0.);
 float mu=dot(d,uSun),pr=.0597*(1.+mu*mu),g=.76,pm=.1194*(1.-g*g)*(1.+mu*mu)/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));vec3 L=vec3(0.);vec2 od=vec2(0.);vec3 br=BR*clear;float bm=BM*clear,dt=(b-a)/float(N);
 for(int i=0;i<N;i++){vec3 p=d*(a+(float(i)+.5)*dt)-uC;float r=length(p),h=max(r-RE,0.),cz=dot(p,uSun)/r;vec2 q=vec2(exp(-h/8.),exp(-h/1.2)*.8)*dt;od+=q*.5;
  float cs=max(cz,.0)+.05;vec2 os=vec2(8.,1.)*(q/dt)/cs;vec3 t=exp(-(br*(od.x+os.x)+bm*(od.y+os.y)));L+=t*(br*pr*q.x+bm*pm*q.y)*smoothstep(-.12,.08,cz);od+=q*.5;}
 through=exp(-(br*od.x+bm*od.y));return L*uHaze;}`;
  const OUT =
    '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor.rgb+=(hash(gl_FragCoord.xy)-.5)/255.;}';
  // kind: 0 the rest of the globe, 1 coarse layer, 2 fine tile, 3 island in the open sea
  const f1 = v => v.toFixed(4);
  // The national parks, see parques.js. uParks: shown or not. uPark: a picture of the distance to the edge of the nearest park, uPkBox: its west, south, width and height, uPkKm: the kilometres outside and inside that it covers
  const area = () => ({
    uPark: { value: null },
    uPkBox: { value: new T.Vector4(0, 0, 1, 1) },
    uPkKm: { value: new T.Vector2(2, 14) },
  });
  // Strong at the edge, in a band about as wide on the screen near and far, and faint inside. The ground keeps its light and shade. Not on water
  const PARK = `if(uParks>0.){vec2 pu=(gp-uPkBox.xy)/uPkBox.zw;float km=texture2D(uPark,pu).r*(uPkKm.x+uPkKm.y)-uPkKm.x,on=step(0.,pu.x)*step(pu.x,1.)*step(0.,pu.y)*step(pu.y,1.);
  float land=1.-smoothstep(2.2,3.4,c.b/max(c.r,.001))*(1.-smoothstep(.05,.13,l)),edge=1.-smoothstep(0.,clamp(dist*.014,.6,6.),km),far=smoothstep(500.,1800.,dist);
  c=mix(c,vec3(.16,.66,.07)*(.17+.8*min(l,.9)),on*land*uParks*smoothstep(-.1,.1,km)*min(mix(.3,.55,far)+.34*edge+.3*smoothstep(.5,1.1,l),.9));}`;
  // On land and on water alike. The ground keeps its light and shade
  const ZONE = `if(uZnOn>0.){vec2 zu=(gp-uZnBox.xy)/uZnBox.zw,zi=step(0.,zu)*step(zu,vec2(1.));c=mix(c,vec3(.95,.13,.66)*(.24+.8*min(l,.9)),texture2D(uZone,zu).r*zi.x*zi.y*uZnOn*.66);}`;
  // A region has a coarse layer and a grid of fine tiles over it. mask: which tiles are showing. soft: over how many degrees the coarse layer blends into the globe
  const region = ({ wide, west, top, w, h, cols, rows }, more) => {
    const mask = new Uint8Array(cols * rows),
      MT = new T.DataTexture(mask, cols, rows, T.RedFormat);
    MT.unpackAlignment = 1;
    MT.needsUpdate = true;
    return {
      ...{ wide, west, top, w, h, cols, rows },
      ...more,
      U: { uWide: { value: null }, uMask: { value: MT }, ...area() },
      set: (t, on) => {
        mask[Math.round((top - t.b - h) / h) * cols + Math.round((t.a - west) / w)] = on ? 255 : 0;
        MT.needsUpdate = true;
      },
    };
  };
  X.top = X.top ?? -17;
  const main = region(
      { wide: X.wide, west: -78, top: X.top, w: X.w, h: X.h, cols: 8, rows: 27 },
      { soft: [0.3, 2.5], ramp: 40 },
    ),
    south = X.south && region(X.south, { soft: [0.1, 1.2], ramp: 20 });
  const { west: ww, south: ws, east: we, north: wn } = X.wide;
  const ground = (kind, extra = {}, r = main) => {
    const { west: ww, south: ws, east: we, north: wn } = r.wide,
      parks = kind && r === main;
    return new T.ShaderMaterial({
      uniforms: { ...U, ...r.U, ...extra },
      vertexShader: `attribute float base;uniform float uFade;uniform vec3 uC;uniform vec4 uEdge;varying vec3 vP;varying vec2 vU;varying float vK;
 float edge(vec2 u){vec4 e=mix(vec4(1.),smoothstep(vec4(0.),vec4(.16),vec4(u.x,1.-u.x,u.y,1.-u.y)),uEdge);return e.x*e.y*e.z*e.w;}
 void main(){vU=uv;vec3 p=position;vP=(modelMatrix*vec4(p,1.)).xyz;${kind >= 2 ? 'vK=uFade*edge(uv);vP+=normalize(vP-uC)*base*(1.-vK);' : 'vK=1.;'}gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      fragmentShader:
        `#define N 14\nvarying vec3 vP;varying vec2 vU;varying float vK;uniform sampler2D uGlobe,uWide,uMask,uMap;uniform float uWhite,uGlint;uniform vec4 uBox;${parks ? 'uniform float uParks;uniform sampler2D uPark,uZone;uniform vec4 uPkBox,uZnBox;uniform vec2 uPkKm;uniform float uZnOn;' : ''}` +
        AIR +
        `
 vec3 tex(sampler2D t,vec2 u){return texture2D(t,u).rgb*uWhite;}
 void main(){float dist=length(vP);vec3 d=vP/dist,n=normalize(vP-uC),c;${kind == 0 ? '// The mesh is coarse and cuts below the sphere: measure to the sphere itself\nvec2 e=hit(d,RE);if(e.x>0.)dist=mix(dist,e.x,smoothstep(.05,.15,dot(n,-d)));' : ''}
 ${
   kind == 0
     ? `vec2 g=vec2(vU.x*360.-180.,vU.y*180.-90.);if(g.x>${f1(ww + 0.3)}&&g.x<${f1(we - 0.3)}&&g.y>${f1(ws + 0.3)}&&g.y<${f1(wn - 0.3)})discard;c=tex(uGlobe,vU);`
     : kind == 1
       ? `vec2 g=mix(vec2(${f1(ww)},${f1(ws)}),vec2(${f1(we)},${f1(wn)}),vU);// Far away and on the sea, let the coarse layer show a pixel past each tile edge, or the gaps glitter
  vec2 m=vec2((g.x-(${f1(r.west)}))/${f1(r.w)},(${f1(r.top)}-g.y)/${f1(r.h)}),n0=m/vec2(${f1(r.cols)},${f1(r.rows)}),e=.5-abs(fract(m)-.5);float far=1.5*max(smoothstep(220.,420.,dist),step(length(vP-uC),RE+.02));if(min(e.x-fwidth(m.x)*far,e.y-fwidth(m.y)*far)>0.&&n0.x>0.&&n0.x<1.&&n0.y>0.&&n0.y<1.&&texture2D(uMask,n0).r>.5)discard;
  vec2 q=min(vU,1.-vU)*vec2(${f1(we - ww)},${f1(wn - ws)});float k=smoothstep(${f1(r.soft[0])},${f1(r.soft[1])},min(q.x,q.y));c=mix(tex(uGlobe,vec2((g.x+180.)/360.,(g.y+90.)/180.)),tex(uWide,vU),k);`
       : kind == 2
         ? `c=mix(tex(uWide,uBox.xy+vU*uBox.zw),tex(uMap,vU),vK);`
         : `vec2 g=uBox.xy+vU*uBox.zw,w=(g-vec2(${f1(ww)},${f1(ws)}))/vec2(${f1(we - ww)},${f1(wn - ws)});
  c=mix(mix(tex(uGlobe,vec2((g.x+180.)/360.,(g.y+90.)/180.)),tex(uWide,w),smoothstep(.3,2.5,g.x-(${f1(ww)}))),tex(uMap,vU),vK);`
 }
 // Glitter of the sun on dark water
 float l=dot(c,vec3(.3,.6,.1)),wet=smoothstep(3.5,7.,c.b/max(c.r,.001))*(1.-smoothstep(.05,.13,l));${parks ? (kind == 2 ? `vec2 gp=mix(vec2(${f1(ww)},${f1(ws)}),vec2(${f1(we)},${f1(wn)}),uBox.xy+vU*uBox.zw);` : 'vec2 gp=g;') + PARK + ZONE : ''}vec3 hv=normalize(uSun-d);float nh=max(dot(n,hv),0.),fr=.02+.98*pow(1.-max(dot(n,-d),0.),5.);
 c+=wet*(vec3(1.,.86,.66)*(pow(nh,300.)*.5+pow(nh,60.)*.10)*uGlint+vec3(.16,.25,.42)*fr*.5);
 c*=smoothstep(-.12,.38,dot(n,uSun));vec3 t,a=air(d,dist,.42,t);gl_FragColor=vec4(c*t+a,1.);` +
        OUT,
    });
  };
  const texture = async (n, o = {}) => {
    const im = await createImageBitmap(await get(n), {
        imageOrientation: 'flipY',
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      }),
      t = new T.Texture(im);
    t.flipY = false;
    t.colorSpace = T.SRGBColorSpace;
    t.generateMipmaps = true;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.anisotropy = aniso;
    Object.assign(t, o);
    t.needsUpdate = true;
    t.onUpdate = () => {
      im.close();
      t.onUpdate = null;
    };
    return t;
  };
  const free = function () {
    this.array = null;
  };
  const mesh = (m, mat) => {
    const g = new T.BufferGeometry(),
      at = (n, A, k) => g.setAttribute(n, new T.BufferAttribute(A, k).onUpload(free));
    at('position', m.P, 3);
    at('uv', m.U, 2);
    at('base', m.B, 1);
    g.setIndex(new T.BufferAttribute(m.I, 1).onUpload(free));
    g.boundingSphere = new T.Sphere(new T.Vector3(), m.rad + 12);
    const o = new T.Mesh(g, mat);
    o.userData.c = m.c;
    S.add(o);
    return o;
  };
  // Lowers the edges of a coarse layer to the sea, so that it joins the globe
  const taper = (z, { rows, cols }, n) => {
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const e = Math.min(r, c, rows - 1 - r, cols - 1 - c);
        if (e < n) z[r * cols + c] *= e / n;
      }
  };
  const [wz] = await Promise.all([
    get('wide.bin').then(b => heights(b, X.wide.rows, X.wide.cols, X.unit)),
    texture('wide.avif').then(t => (main.U.uWide.value = t)),
    texture('globe.avif', { wrapS: T.RepeatWrapping }).then(t => (U.uGlobe.value = t)),
  ]);
  {
    const { cols } = X.wide;
    taper(wz, X.wide, main.ramp);
    // The islands have their own ground, so the coarse layer is open sea there
    for (const { a, b, w: iw, h } of X.islands ?? []) {
      const k = (X.wide.east - ww) / (cols - 1);
      for (let r = Math.floor((wn - b - h) / k) - 1; r <= (wn - b) / k + 1; r++)
        for (let c = Math.max(0, Math.floor((a - ww) / k) - 1); c <= (a + iw - ww) / k + 1; c++) wz[r * cols + c] = 0;
    }
  }
  const none = { uFade: { value: 1 }, uEdge: { value: new T.Vector4() } };
  mesh(patch(new Float32Array(181 * 361), 181, 361, -180, 90, 1, 1, 1), ground(0, none));
  const coarse = (z, r) => {
    const { rows, cols, west, east, south, north } = r.wide,
      m = ground(1, none, r);
    mesh(patch(z, rows, cols, west, north, (east - west) / (cols - 1), (north - south) / (rows - 1), X.lift), m);
    return m;
  };
  coarse(wz, main);
  // The sky: air above the horizon, black space beyond it
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { ...U, uInv: { value: new T.Matrix4() } },
      depthTest: false,
      depthWrite: false,
      vertexShader:
        'varying vec3 d;uniform mat4 uInv;void main(){vec4 p=uInv*vec4(position.xy,1.,1.);d=p.xyz/p.w;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader:
        '#define N 24\nvarying vec3 d;' +
        AIR +
        'void main(){vec3 r=normalize(d),t;vec3 a=air(r,1e9,.42+.58*smoothstep(-.004,.03,dot(r,normalize(-uC))+sqrt(max(0.,1.-RE*RE/dot(uC,uC)))),t);float s=dot(r,uSun);a+=t*vec3(1.,.93,.8)*(smoothstep(.99996,.99999,s)*30.+pow(max(s,0.),900.)*.6);gl_FragColor=vec4(a,1.);' +
        OUT,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  S.add(sky);
  // Fine tiles come and go with the camera
  const tiles = [],
    parks = Object.fromEntries((X.islands ?? []).map(i => ['parques_' + i.name, area()]));
  const add = (list, r, name) => {
    const key = (a, b) => a + ',' + b,
      has = new Set(list.map(([a, b]) => key(a, b))),
      { w, h } = r;
    // big: the image has twice the pixels per side. Phones load it at half size
    for (const [a, b, big] of list)
      tiles.push({
        id: tiles.length,
        a,
        b,
        name: name(a, b),
        c: point(b + h / 2, a + w / 2),
        edge: new T.Vector4(
          +!has.has(key(a - w, b)),
          +!has.has(key(a + w, b)),
          +!has.has(key(a, b - h)),
          +!has.has(key(a, b + h)),
        ),
        near: NEAR,
        r,
        w,
        h,
        half: big && lite,
        state: 0,
        try: 0,
      });
  };
  add(X.tiles, main, (a, b) => `${-a}_${Math.round(-b * 10)}`);
  for (const { name, a, b, w, h, grid, unit } of X.islands ?? [])
    tiles.push({
      id: tiles.length,
      a,
      b,
      name,
      c: point(b + h / 2, a + w / 2),
      edge: new T.Vector4(1, 1, 1, 1),
      near: ISLE,
      w,
      h,
      isle: { grid, unit },
      state: 0,
      try: 0,
    });
  const base = sampler(wz, X.wide),
    workers = [0, 1].map(() => {
      const k = new Worker(new URL('./tile.worker.js', import.meta.url), { type: 'module' });
      k.postMessage({ index: X, wide: wz });
      k.onmessage = ({ data: d }) => {
        const t = tiles[d.id];
        d.error ? t.fail(Error(d.error)) : t.done(d);
        t.done = t.fail = null; // Safari keeps the answer, 17 MB of pixels, for as long as these exist
      };
      return k;
    });
  let busy = 0,
    ready = [];
  // The Antarctic, downloaded only when the camera goes there
  let far = null,
    asked = null;
  const goSouth = () =>
    (asked ??= (async () => {
      if (!south) return;
      try {
        const { rows, cols } = south.wide,
          [z, t] = await Promise.all([
            get('ant_wide.bin').then(b => heights(b, rows, cols, X.unit)),
            texture('ant_wide.avif'),
          ]);
        taper(z, south.wide, south.ramp);
        for (const k of workers) k.postMessage({ south: z });
        south.U.uWide.value = t;
        far = sampler(z, south.wide);
        // In front of the globe, which is at the same height
        Object.assign(coarse(z, south), { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
        add(X.south.tiles, south, (a, b) => `ant_${-a}_${-b}`);
      } catch (e) {
        console.error(e);
        setTimeout(() => (asked = null), 5000);
      }
    })());
  const load = async t => {
    t.state = 1;
    busy++;
    try {
      const m = new Promise((a, b) => {
        t.done = a;
        t.fail = b;
      });
      workers[t.id % 2].postMessage({
        id: t.id,
        url: new URL(D + t.name, location.href).href,
        tile: [t.a, t.b, t.w, t.h],
        isle: t.isle,
        south: t.r === south,
        half: t.half,
      });
      const { g, map } = await m;
      bytes += X.sizes[t.name + '.bin'] + X.sizes[t.name + '.avif'];
      ready.push({ t, g, map, row: 0 });
    } catch (e) {
      t.state = 0;
      t.try = performance.now() + 3000 * 2 ** Math.min(4, (t.n = (t.n || 0) + 1));
      busy--;
    }
  };
  // Gives the oldest waiting tile its next rows, and shows it when it has them all. A whole image at once would stop the picture for 40 ms
  const show = rows => {
    const e = ready[0];
    if (!e) return false;
    const { t, g } = e,
      { px, w: W, h: H } = e.map;
    if (!e.tex) {
      const x = (e.tex = new T.DataTexture(null, W, H));
      x.colorSpace = T.SRGBColorSpace;
      x.magFilter = T.LinearFilter;
      x.minFilter = T.LinearMipmapLinearFilter;
      x.generateMipmaps = true;
      x.anisotropy = aniso;
      x.source.dataReady = false; // only the room for it
      x.needsUpdate = true;
      G.initTexture(x);
    }
    const n = Math.min(rows, H - e.row),
      part = new T.DataTexture(px.subarray(e.row * W * 4, (e.row + n) * W * 4), W, n);
    part.colorSpace = T.SRGBColorSpace;
    e.tex.mipmapsAutoUpdate = e.row + n === H; // the smaller sizes once, with the last rows
    G.copyTextureToTexture(part, e.tex, null, new T.Vector2(0, e.row));
    e.row += n;
    if (e.row < H) return true;
    const map = e.tex;
    ready.shift();
    px.buffer.transfer?.(0); // gives the memory back now, not when the browser gets to it
    busy--;
    t.map = map;
    const { wide: w } = t.r ?? main;
    const own = {
      ...(t.isle && parks['parques_' + t.name]),
      uMap: { value: map },
      uFade: { value: 0 },
      uEdge: { value: t.edge },
      uBox: {
        value: t.isle
          ? new T.Vector4(t.a, t.b, t.w, t.h)
          : new T.Vector4(
              (t.a - w.west) / (w.east - w.west),
              (t.b - w.south) / (w.north - w.south),
              t.w / (w.east - w.west),
              t.h / (w.north - w.south),
            ),
      },
    };
    t.mat = ground(t.isle ? 3 : 2, own, t.r);
    if (t.isle) {
      // In front of the coarse sea, which is at the same height
      t.mat.polygonOffset = true;
      t.mat.polygonOffsetFactor = -1;
      t.mat.polygonOffsetUnits = -4;
    }
    t.o = mesh(g, t.mat);
    t.state = 2;
    t.t0 = performance.now();
    t.r?.set(t, true);
    return true;
  };
  const drop = t => {
    S.remove(t.o);
    t.o.geometry.dispose();
    t.mat.dispose();
    t.map.dispose();
    t.o = t.map = t.mat = null;
    t.state = 0;
    t.r?.set(t, false);
  };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  let eye = [0, 0, 0];
  // aim: a point ahead, so that tiles in front load before those behind
  const stream = aim => {
    for (const t of tiles) t.d = Math.min(dist(t.c, eye), dist(t.c, aim) + 40);
    const by = [...tiles].sort((a, b) => a.d - b.d),
      now = performance.now();
    by.forEach((t, i) => {
      if (t.state === 2 && (t.d > t.near + 400 || i >= MOST + 3)) drop(t);
    });
    for (let i = 0; i < Math.min(MOST, by.length) && busy < BUSY; i++) {
      const t = by[i];
      if (!t.state && t.d < t.near && t.try < now) load(t);
    }
  };
  const height = (lat, lon) => (lat < -58 ? (far?.(lat, lon) ?? 0) : base(lat, lon));
  // v: {lat,lon of the point looked at, d distance km, a compass direction of view, p angle of the camera above the horizon, f lens}
  const camera = v => {
    const x = axes(v.lat, v.lon),
      g = (height(v.lat, v.lon) * X.lift) / 1000,
      t = point(v.lat, v.lon, g),
      s = Math.sin(v.a * RAD),
      c = Math.cos(v.a * RAD),
      q = Math.cos(v.p * RAD),
      u = Math.sin(v.p * RAD);
    return [0, 1, 2].map(i => t[i] + v.d * (u * x.up[i] - q * (s * x.east[i] + c * x.north[i])));
  };
  const V = a => new T.Vector3(...a);
  let moving = false,
    zoneAt = 0; // when the zone of an earthquake began to show
  // still: the camera does not move, so a slow frame does not show
  const draw = (v, ahead, still) => {
    if (v.lat < -52 || v.d > 5000) goSouth();
    eye = camera(v);
    const x = axes(v.lat, v.lon),
      g = (height(v.lat, v.lon) * X.lift) / 1000,
      t = point(v.lat, v.lon, g),
      r = Math.hypot(...eye),
      alt = r - R,
      // From far away the sun stands higher, or half of what is in view would be in the dark
      k0 = Math.min(1, Math.max(0, (alt - 3000) / 3000)),
      az = X.sun[0] * RAD,
      el = (X.sun[1] + 33 * k0) * RAD;
    const s = [0, 1, 2].map(
      i => Math.sin(az) * Math.cos(el) * x.east[i] + Math.cos(az) * Math.cos(el) * x.north[i] + Math.sin(el) * x.up[i],
    );
    U.uSun.value.set(...s);
    U.uGlint.value = 1 / (1 + (alt / 500) ** 2);
    U.uC.value.set(-eye[0], -eye[1], -eye[2]);
    cam.position.set(0, 0, 0);
    cam.fov = v.f || 40;
    cam.near = Math.max(0.5, alt * 0.08);
    cam.far = Math.sqrt(r * r - R * R) + Math.min(9000, 1500 + alt);
    cam.updateProjectionMatrix();
    const sn = Math.sin(v.a * RAD),
      cs = Math.cos(v.a * RAD),
      k = Math.cos(v.p * RAD),
      j = Math.sin(v.p * RAD);
    cam.up.set(...[0, 1, 2].map(i => k * x.up[i] + j * (sn * x.east[i] + cs * x.north[i])));
    cam.lookAt(t[0] - eye[0], t[1] - eye[1], t[2] - eye[2]);
    cam.updateMatrixWorld();
    sky.material.uniforms.uInv.value
      .copy(cam.projectionMatrix)
      .multiply(new T.Matrix4().copy(cam.matrixWorldInverse).setPosition(0, 0, 0))
      .invert();
    stream(ahead ? point(...ahead) : t);
    const popped = show(still ? 1e9 : ROWS);
    moving = popped || busy > 0 || (!!asked && !far && !!south);
    const now = performance.now();
    for (const q of tiles)
      if (q.o) {
        const f = Math.min(1, (now - q.t0) / 700);
        q.mat.uniforms.uFade.value = f * f * (3 - 2 * f);
        if (f < 1) moving = true;
      }
    if (zoneAt) {
      U.uZnOn.value = Math.min(1, (now - zoneAt) / 400);
      if (U.uZnOn.value < 1) moving = true;
    }
    for (const o of S.children)
      if (o.userData.c) {
        const c = o.userData.c;
        o.position.set(c[0] - eye[0], c[1] - eye[1], c[2] - eye[2]);
      }
    G.render(S, cam);
    return alt;
  };
  // Where a point of the ground is on screen, or null behind the horizon
  const q = new T.Vector3(),
    project = p => {
      const d = p.map((v, i) => v - eye[i]),
        l = Math.hypot(...d),
        r = Math.hypot(...eye),
        b = (d[0] * eye[0] + d[1] * eye[1] + d[2] * eye[2]) / l;
      if (b < 0) {
        const h = b * b - (r * r - (R - 4) ** 2);
        if (h > 0 && -b - Math.sqrt(h) < l - 30) return null;
      }
      q.set(...d).project(cam);
      return q.z < 1 ? [q.x, q.y, l] : null;
    };
  // The point of the ground at a point of the window, as [lat, lon]. high: another function for the height of the ground
  const pick = (x, y, high) =>
    pickAlong(
      new T.Vector3((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2, 0.5).unproject(cam).normalize().toArray(),
      high,
    );
  // The same in a direction from the camera
  const pickAlong = (v, high = height) => {
    const d = new T.Vector3(...v),
      at = l => [eye[0] + d.x * l, eye[1] + d.y * l, eye[2] + d.z * l],
      b = d.x * eye[0] + d.y * eye[1] + d.z * eye[2],
      e = Math.hypot(...eye) ** 2,
      cut = r => Math.sqrt(b * b - e + r * r),
      above = l => {
        const p = at(l),
          [lat, lon] = latlon(p);
        return Math.hypot(...p) - R - (high(lat, lon) * X.lift) / 1000;
      },
      top = cut(R + 12);
    if (!(b < 0) || isNaN(top)) return null;
    // From above the highest mountains to the sea, or to the other side of the air over the horizon
    let near = Math.max(0, -b - top),
      far = -b - (cut(R) || -top);
    const step = (far - near) / 200;
    for (let i = 1; i <= 200; i++)
      if (above(near + step) <= 1e-3) {
        far = near + step;
        for (let k = 0; k < 8; k++) {
          const m = (near + far) / 2;
          if (above(m) > 0) near = m;
          else far = m;
        }
        return latlon(at(far));
      } else near += step;
    return null;
  };
  const setParks = async (maps, km) => {
    const all = await Promise.all(
      maps.map(m => texture(m.name + '.webp', { format: T.RedFormat, colorSpace: T.NoColorSpace })),
    );
    maps.forEach((m, i) => {
      const u = m.name === 'parques' ? main.U : parks[m.name];
      u.uPark.value = all[i];
      u.uPkBox.value.set(...m.box);
      u.uPkKm.value.set(...km);
    });
  };
  // z: { data, W, H, box }, or null for none. It fades in
  const showZone = z => {
    U.uZone.value?.dispose();
    U.uZone.value = null;
    U.uZnOn.value = 0;
    zoneAt = z ? performance.now() : 0;
    if (!z) return;
    const t = (U.uZone.value = new T.DataTexture(z.data, z.W, z.H, T.RedFormat));
    t.unpackAlignment = 1;
    t.magFilter = t.minFilter = T.LinearFilter;
    t.needsUpdate = true;
    U.uZnBox.value.set(...z.box);
  };
  return {
    X,
    pick,
    pickAlong,
    setParks,
    showZone,
    showParks: v => {
      U.uParks.value = v ? 1 : 0;
    },
    S,
    draw,
    camera,
    project,
    height,
    goSouth,
    resize: (a, b) => {
      G.setSize(a, b, false);
      cam.aspect = a / b;
    },
    get moving() {
      return moving;
    },
    get stats() {
      return { bytes, tiles: tiles.filter(t => t.state === 2).length, busy, info: G.info.render, mem: G.info.memory };
    },
  };
}
