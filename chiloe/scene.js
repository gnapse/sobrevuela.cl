import { mapSizes } from '../portada/mapas.js';
import { background, woodFile } from '../portada/progreso.js';
import { woodMap } from '../portada/arboleda.js';
// Castro, a sample for the flyover of Chiloé: the church of San Francisco, the palafitos of Gamboa and what is around. Metres from a point beside the church: x east, y altitude above the high tide, z south.
import * as T from 'three';
import { sectors } from '../portada/sectores.js';
import { timberHouse } from '../portada/paisaje.js';
import { detailsEnabled } from '../portada/detalle.js';
import { sunShadow } from '../portada/sombra.js';
import { Kit } from '../portada/kit.js';
import { look } from '../portada/look.js';
import { shadeBoxes } from '../portada/shade.js';
import { church } from './church.js';
import { KNOWN, plain, boat } from './palafitos.js';
import { random, col } from '../portada/color.js';
import { home, trees } from '../portada/town.js';
import { pole, wires, globes, car } from '../portada/props.js';
import { bridge, spot } from './puente.js';
import { around, done, sign, lamp as post, light as signal, stop, pot } from './around.js';
import { land as island, woods, cottages, farms, roads } from './land.js';
import { unpack } from './unpack.js';
import * as AC from './achao.js';
import * as DA from './dalcahue.js';
import * as CO from './chonchi.js';
const D = 'data/web/',
  BOX = { x: -1700, z: -1500, w: 3200, h: 3000, s: 4, c: 801, r: 751 },
  CASTRO = { x0: BOX.x, z0: BOX.z, w: BOX.w, h: BOX.h },
  FINE = { plaza: [-70, -64, 186, 204], gamboa: [-740, -100, 240, 440] },
  CHURCH = [65, 43.45, 18.5],
  SIGN = [64.2, 40.2],
  FLOOR = 3.15,
  { ACHAO, inAchao } = AC,
  { DALCAHUE, inDalcahue } = DA,
  { CHONCHI, inChonchi } = CO;
// lite: for phones. Smaller shadow and reflection maps
export async function createScene(canvas, W, H, progress = () => {}, { lite = false } = {}) {
  const tasks = [],
    sizes = await mapSizes(D),
    woodsName = woodFile(sizes);
  const get = async n => {
      const q = await fetch(D + n);
      if (!q.ok) throw Error(`${n}: ${q.status}`);
      return q;
    },
    int = async n => new Int16Array(await (await get(n)).arrayBuffer());
  const R = new T.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: !lite,
    powerPreference: 'high-performance',
  });
  R.setPixelRatio(1);
  R.setSize(W, H, false);
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = 0.95;
  const S = new T.Scene(),
    cam = new T.PerspectiveCamera(35, W / H, 0.5, 240000),
    aniso = Math.min(lite ? 4 : 16, R.capabilities.getMaxAnisotropy()),
    L = look(R, aniso);
  // A morning of December: the only hours when the sun reaches the front of the church, which looks south
  // The church of Achao looks north: there it is later, with a higher sun from the north-east
  const SUN = [107, 19],
    LATE = { x: 22746, z: -790, near: 3500, far: 12000, sun: [52, 36] },
    warm = [new T.Color(1, 0.86, 0.68), new T.Color(1, 0.92, 0.8)];
  L.aim(...SUN);
  const SH = lite ? 2048 : 4096,
    lamp = new T.DirectionalLight(warm[0], 5.4),
    sc = lamp.shadow.camera;
  sc.near = 10;
  sunShadow(R, lamp, SH);
  S.add(lamp, lamp.target, L.dome);
  S.environment = L.env();
  S.environmentIntensity = 0.9;
  let half = 0,
    hour = 0;
  const lit = new T.Vector3(1e9, 0, 0),
    light = (p, d) => {
      const h = 2 ** (Math.round(Math.log2(Math.min(14000, Math.max(45, d * 0.8))) * 2) / 2);
      let u = Math.min(1, Math.max(0, (LATE.far - Math.hypot(p.x - LATE.x, p.z - LATE.z)) / (LATE.far - LATE.near)));
      u = Math.round(u * u * (3 - 2 * u) * 40) / 40;
      if (h === half && u === hour && p.distanceTo(lit) < half * 0.2) return;
      if (u !== hour) {
        hour = u;
        L.aim(...SUN.map((a, i) => a + (LATE.sun[i] - a) * u));
        lamp.color.lerpColors(...warm, u);
      }
      half = h;
      sc.left = sc.bottom = -h;
      sc.right = sc.top = h;
      const from = Math.max(4500, h * 3.2);
      sc.far = from * 2;
      sc.updateProjectionMatrix();
      const tx = (2 * h) / SH;
      lamp.shadow.normalBias = tx * 2.4;
      lamp.shadow.bias = -0.00002 - (tx * 1.2) / sc.far;
      lamp.shadow.radius = 1.6;
      lit.copy(p);
      lamp.target.position.copy(p);
      lamp.position.copy(p).addScaledVector(L.sun, from);
      R.shadowMap.needsUpdate = true;
    };
  const tex = async (n, format = T.RGBAFormat) => {
    const im = await createImageBitmap(await (await get(n)).blob(), {
        imageOrientation: 'none',
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      }),
      t = new T.Texture(im);
    t.flipY = false;
    t.format = format;
    if (format === T.RGBAFormat) t.colorSpace = T.SRGBColorSpace;
    t.minFilter = T.LinearMipmapLinearFilter;
    t.anisotropy = aniso;
    t.needsUpdate = true;
    return t;
  };
  // Count decoded resources as they finish, regardless of arrival order.
  const download = tasks => {
    let ready = 0;
    progress(0, 'Cargando el mapa…');
    return Promise.all(
      tasks.map(async task => {
        const result = await task;
        progress(0.5 * (++ready / tasks.length));
        return result;
      }),
    );
  };
  const m = lite ? '-m' : '',
    pack = async n => {
      const blob = await (await get(n)).blob();
      return n === woodsName ? woodMap(blob, tasks) : unpack(blob);
    },
    [Zi, Ti, plan, sea, LP, WP, HP, RP, square, lawns, boxes, land, plaza, gamboa, mid, far, map, map2, map3, streaks] =
      await download([
        int('terrain.bin'),
        int('trees.bin'),
        ...['houses.json', 'farms.json'].map(n => get(n).then(r => r.json())),
        ...[`land${m}.bin`, woodsName, 'houses.bin', 'roads.bin'].map(pack),
        ...['achao.json', 'dalcahue.json', 'chonchi.json'].map(n => get(n).then(r => r.json())),
        ...['land', 'plaza', 'gamboa', 'mid' + m, 'far' + m, 'achao', 'dalcahue', 'chonchi'].map(n => tex(n + '.avif')),
        tex(`water${m}.avif`, T.RedFormat),
      ]);
  // Give the browser a chance to paint before each synchronous build step.
  const stage = async (value, label) => {
    progress(value, label);
    await new Promise(resolve => setTimeout(resolve, 0));
  };
  await stage(0.5, 'Preparando las islas…');
  const isle = island(S, L, LP, { mid, far }, CASTRO, lite, [
    { ...ACHAO, level: AC.level, map },
    { ...DALCAHUE, level: DA.level, map: map2 },
    { ...CHONCHI, level: CO.level, map: map3 },
  ]);
  await stage(0.55, 'Preparando el relieve…');
  const lin = (a, w, h, c, r, k) => {
      const j = Math.min(w - 2, Math.max(0, Math.floor(c))),
        i = Math.min(h - 2, Math.max(0, Math.floor(r))),
        u = Math.min(1, Math.max(0, c - j)),
        v = Math.min(1, Math.max(0, r - i)),
        q = i * w + j;
      return ((a[q] * (1 - u) + a[q + 1] * u) * (1 - v) + (a[q + w] * (1 - u) + a[q + w + 1] * u) * v) * k;
    },
    height = (x, z) => {
      const c = (x - BOX.x) / BOX.s,
        r = (z - BOX.z) / BOX.s;
      return c >= 0 && r >= 0 && c <= BOX.c - 1 && r <= BOX.r - 1
        ? lin(Zi, BOX.c, BOX.r, c, r, 0.02)
        : isle.height(x, z);
    },
    ground = (x, z) => Math.max(0, height(x, z)),
    // Height of what is built, for the camera to stay above it
    tops = new Uint8Array(BOX.c * BOX.r),
    // The same for the three squares
    boxed = b => {
      const B = { x: b.x0, z: b.z0, s: 4, c: b.w / 4 + 1, r: b.h / 4 + 1 };
      return [B, new Uint8Array(B.c * B.r)];
    },
    TA = boxed(ACHAO),
    TD = boxed(DALCAHUE),
    TC = boxed(CHONCHI),
    over = ([B, to], x, z) => to[Math.round((z - B.z) / B.s) * B.c + Math.round((x - B.x) / B.s)],
    built = (x, z, l, w, a, h, B = BOX, to = tops) => {
      const R = Math.hypot(l, w) / 2 + 5,
        c = Math.cos(a),
        s = Math.sin(a);
      for (let i = Math.floor((z - R - B.z) / B.s); i <= (z + R - B.z) / B.s; i++)
        for (let j = Math.floor((x - R - B.x) / B.s); j <= (x + R - B.x) / B.s; j++) {
          const dx = B.x + j * B.s - x,
            dz = z - B.z - i * B.s;
          if (
            i < 0 ||
            j < 0 ||
            i >= B.r ||
            j >= B.c ||
            Math.abs(dx * c + dz * s) > l / 2 + 3 ||
            Math.abs(dz * c - dx * s) > w / 2 + 3
          )
            continue;
          to[i * B.c + j] = Math.max(to[i * B.c + j], h);
        }
    },
    // Elsewhere, the trees
    top = (x, z) =>
      x > BOX.x && z > BOX.z && x < BOX.x + BOX.w - 2 && z < BOX.z + BOX.h - 2
        ? tops[Math.round((z - BOX.z) / BOX.s) * BOX.c + Math.round((x - BOX.x) / BOX.s)]
        : inAchao(x, z, 2)
          ? over(TA, x, z)
          : inDalcahue(x, z, 2)
            ? over(TD, x, z)
            : inChonchi(x, z, 2)
              ? over(TC, x, z)
              : isle.height(x, z) > 0
                ? 18
                : 0;
  // --- Ground
  const sheet = (x0, z0, c, r, s, h, skip) => {
    const P = new Float32Array(c * r * 3),
      N = new Float32Array(c * r * 3),
      I = [];
    for (let i = 0; i < r; i++)
      for (let j = 0; j < c; j++) {
        const x = x0 + j * s,
          z = z0 + i * s,
          q = (i * c + j) * 3,
          a = h(x - s, z) - h(x + s, z),
          b = h(x, z - s) - h(x, z + s),
          l = Math.hypot(a, 2 * s, b);
        P.set([x, h(x, z), z], q);
        N.set([a / l, (2 * s) / l, b / l], q);
        if (i + 1 < r && j + 1 < c && !(skip && skip(x + s / 2, z + s / 2))) {
          const o = i * c + j;
          I.push(o, o + c, o + 1, o + 1, o + c, o + c + 1);
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(P, 3));
    g.setAttribute('normal', new T.BufferAttribute(N, 3));
    g.setIndex(I);
    return g;
  };
  const V4 = a => ({ value: new T.Vector4(...a) }),
    soil = (def, extra) => {
      const m = new T.MeshStandardMaterial({ roughness: 0.96 });
      m.defines = { ...m.defines, ...def };
      return L.patch(
        m,
        {
          f: 'uniform sampler2D uM,uP1,uP2,uMid;uniform vec4 uB,uB1,uB2,uMb;',
          col: `vec3 gc=texture2D(uM,(vW.xz-uB.xy)/uB.zw).rgb;float fn=0.,dc=length(vW-cameraPosition);
#ifdef FINE
{vec2 u=(vW.xz-uB1.xy)/uB1.zw,e=min(u,1.-u)*uB1.zw;float m=smoothstep(0.,8.,min(e.x,e.y));if(m>0.){gc=mix(gc,texture2D(uP1,u).rgb,m);fn=m;}}
{vec2 u=(vW.xz-uB2.xy)/uB2.zw,e=min(u,1.-u)*uB2.zw;float m=smoothstep(0.,14.,min(e.x,e.y));if(m>0.){gc=mix(gc,texture2D(uP2,u).rgb,m);fn=m;}}
// At the edges it takes the colour of the landscape
{vec2 u=(vW.xz-uB.xy)/uB.zw,e=min(u,1.-u)*uB.zw;gc=mix(texture2D(uMid,(vW.xz-uMb.xy)/uMb.zw).rgb,gc,smoothstep(0.,220.,min(e.x,e.y)));}
#endif
float a=texture2D(uN,vW.xz/47.).r,b=texture2D(uN,vW.zx/9.7).r,c=texture2D(uN,mat2(.8,.6,-.6,.8)*vW.xz/2.3).r,gr=smoothstep(.02,.4,(gc.g-max(gc.b,gc.r))/max(gc.g,.01)),nr=1.-smoothstep(60.,420.,dc),mx=max(gc.r,max(gc.g,gc.b)),pv=1.-smoothstep(.04,.13,(mx-min(gc.r,min(gc.g,gc.b)))/mx);
gc*=mix(.80+.40*a,.95+.1*a,pv);gc*=mix(1.,.62+.76*b,(.35+.35*gr)*(1.-.8*pv));gc*=1.+pv*nr*(texture2D(uN,vW.xz/1.3).a-.5)*.22;gc*=mix(1.,.5+1.0*c,nr*(.18+.55*gr));
#ifdef FINE
// The paving of the square: patches of small pale tiles in worn concrete
{vec2 p=vW.xz;float in1=step(34.9,p.y)*step(p.y,149.)*step(-44.,p.x)*smoothstep(0.,.3,min(78.6-p.x,length(max(vec2(p.x-70.,43.-p.y),0.))<8.4?1.:-1.))*smoothstep(.10,.16,mx)*(1.-smoothstep(120.,300.,dc));
if(in1>0.){vec2 q=p/vec2(1.05,.7),i=floor(q),t=abs(fract(p/.15)-.5)*.15;float h=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453),w=max(fwidth(p.x),fwidth(p.y));float on=step(.80-.22*smoothstep(.4,.6,texture2D(uN,p/61.).r),h)*in1,ln=smoothstep(.069-w,.073,max(t.x,t.y))*(1.-smoothstep(.03,.12,w));gc=mix(gc*mix(1.,.92,in1),gc*1.28*(.9+.2*fract(h*7.)),on);gc*=1.-.30*ln*on;}}
#endif
// Rock and mud at the shore, dark where the tide has been
float sh=smoothstep(1.3,.1,vW.y);gc=mix(gc,vec3(.13,.112,.088)*(.5+b),sh*.8*(1.-smoothstep(900.,3500.,dc)*.6));gc*=1.-.45*smoothstep(.55,.05,vW.y);
// Steep banks have grass and bushes, not the colour of the town
float st=smoothstep(.86,.72,normalize(vG).y);gc=mix(gc,vec3(.048,.085,.026)*(.5+b),st*.7);
diffuseColor.rgb=gc;`,
          nor: 'if(gr>.0||sh>.0){vec2 g=(texture2D(uN,vW.xz/3.7).gb-.5)*.9*nr*max(gr,sh)+(texture2D(uN,vW.xz/19.).gb-.5)*.5*max(gr,sh);normal=normalize((viewMatrix*vec4(normalize(normalize(vG)-vec3(g.x,0.,g.y)),0.)).xyz);}',
        },
        extra,
      );
    };
  const bx = [BOX.x, BOX.z, BOX.w, BOX.h],
    near = new T.Mesh(
      sheet(BOX.x, BOX.z, BOX.c, BOX.r, BOX.s, height),
      soil(
        { FINE: 1 },
        {
          ...isle.U,
          uM: { value: land },
          uB: V4(bx),
          uP1: { value: plaza },
          uB1: V4(FINE.plaza),
          uP2: { value: gamboa },
          uB2: V4(FINE.gamboa),
        },
      ),
    );
  near.castShadow = near.receiveShadow = true;
  S.add(near);
  // --- What is built
  const add = k => {
    const m = k.mesh(L.built);
    S.add(m);
    return m;
  };
  const K1 = church(L.built, CHURCH);
  add(K1);
  await stage(0.6, 'Construyendo los pueblos…');
  let K3;
  const xs = plan.street,
    street = y => {
      const i = Math.min(xs.length - 2, Math.max(0, Math.floor((y - xs[0][1]) / 10))),
        t = (y - xs[i][1]) / 10;
      return xs[i][0] + (xs[i + 1][0] - xs[i][0]) * t;
    };
  const K2 = new Kit(),
    // The front of the row: from the houses on the map
    fronts = plan.row.map(h => [
      h[1],
      h[0] + Math.max(Math.abs((Math.cos(h[5]) * h[3]) / 2), Math.abs((Math.sin(h[5]) * h[3]) / 2)),
    ]),
    front = y => {
      let a = 0,
        w = 0;
      for (const [v, x] of fronts) {
        const k = Math.exp(-(((v - y) / 14) ** 2));
        a += x * k;
        w += k;
      }
      return a / w;
    },
    put = (y, x, tilt) => {
      const A = Math.PI / 2 + tilt,
        s = Math.sin(A),
        c = Math.cos(A);
      K2.place(x, FLOOR, -y, A);
      K2.low = (a, b) => height(x + a * c + b * s, -y - a * s + b * c) - FLOOR;
    },
    lo = Math.min(...KNOWN.map(h => h.y - h.w / 2)),
    hi = Math.max(...KNOWN.map(h => h.y + h.w / 2));
  for (const [i, h] of KNOWN.entries()) {
    K2.seed = (i * 0.37 + 0.11) % 1;
    put(h.y, front(h.y) + (h.x || 0) + 0.8, 0.035);
    h.build(K2, random(i + 40), h.w, h.l);
  }
  // The others, in their places on the map
  for (const [i, h] of plan.row.entries()) {
    const [x, y, , l, w, a] = h,
      along = Math.abs(Math.cos(a)) > 0.7,
      L1 = along ? l : w,
      W1 = along ? w : l;
    if (y + W1 / 2 > lo + 0.5 && y - W1 / 2 < hi - 0.5) continue;
    if (W1 < 3 || L1 < 4) continue;
    K2.seed = (i * 0.61 + 0.2) % 1;
    let t = along ? a : a - Math.PI / 2;
    t = ((t + Math.PI / 2) % Math.PI) - Math.PI / 2;
    if (t < -Math.PI / 2) t += Math.PI;
    put(y, x + (L1 / 2) * Math.cos(t), t);
    plain(K2, random(i + 900), Math.max(4, W1 - 0.4), L1);
  }
  // Boats
  for (const [i, [x, y, a, c]] of [
    [-584, -96, 0.3, '#a83232'],
    [-588, -150, 1.2, '#3f7a5c'],
    [-578, -40, 2.1, '#c79a2e'],
    [-560, -205, 0.8, '#3c6a94'],
    [-588, -186, 1.7, '#d3d0c5'],
    [-540, -130, 2.6, '#8a3a30'],
  ].entries()) {
    K2.seed = i / 7;
    K2.place(x, 0.02, -y, a);
    boat(K2, col(c));
  }
  add(K2);
  // Street of Gamboa and around the church
  {
    const k = new Kit(),
      tops = [];
    for (let y = -300, i = 0; y <= 10; y += 27, i++) {
      const x = street(y) + 4.6,
        g = height(x, -y);
      k.place(x, g, -y, Math.PI * 1.5);
      pole(k, 8.4, i % 3 === 1);
      tops.push([x, g + 7.9, -y]);
    }
    for (let i = 0; i + 1 < tops.length; i++) wires(k, tops[i], tops[i + 1]);
    const st = [];
    for (let y = -97; y <= 130; y += 32) {
      const x = 91.4;
      k.place(x, height(x, -y), -y, Math.PI * 1.5);
      pole(k, 8.8, (y + 97) % 64 === 0);
      st.push([x, height(x, -y) + 8.3, -y]);
    }
    for (let i = 0; i + 1 < st.length; i++) wires(k, st[i], st[i + 1]);
    for (const [x, y] of [
      [-10, -36],
      [8, -36],
      [26, -36],
      [44, -36],
      [52, -46],
      [18, -60],
      [18, -78],
      [2, -70],
      [36, -70],
      [-20, -44],
      [69, -49],
    ]) {
      k.place(x, height(x, -y), -y);
      globes(k);
    }
    const r = random(77),
      paint = ['#a92b2b', '#d9dadb', '#d9dadb', '#8f9498', '#2b3036', '#33506e', '#c9c6bd', '#5d1f24'];
    for (const [x, y, a] of [
      [31.5, -26.8, 0],
      [38, -26.8, 0],
      [43.6, -26.7, 0],
      [2, -26.9, 0],
      [57, -31.6, Math.PI],
      [71, -30.6, Math.PI],
      [88.7, 20, 1.57],
      [86, 41, -1.57],
      [88.6, 63, 1.57],
      [86, -61, -1.57],
      [-10, -26.8, 0],
      [-16.5, -26.8, 0],
    ]) {
      k.seed = r();
      k.place(x, height(x, -y) + 0.02, -y, a);
      car(k, col(paint[Math.floor(r() * 8)]), r() < 0.3 ? 1.12 : 1);
    }
    for (const y of [-20, -58, -96, -131, -170, -212, -250]) {
      const x = street(y) - 2.6;
      k.seed = r();
      k.place(x, height(x, -y) + 0.02, -y, 1.5);
      car(k, col(paint[Math.floor(r() * 8)]), r() < 0.3 ? 1.12 : 1);
    }
    // The pavement in front of the church, with two steps down to the street and a yellow edge
    k.place(0, 0, 0);
    k.seed = 0.3;
    const g = height(60, 24),
      tan = col('#a89a82'),
      grey = col('#8f8a80');
    k.box(26, 79.4, g - 1, g + 0.2, 20.4, 24.4, tan, 0);
    k.box(26, 79.6, g - 1, g + 0.07, 24.4, 24.85, grey, 0);
    k.box(26, 79.8, g - 1, g - 0.04, 24.85, 25.3, grey, 0);
    k.box(46, 79.8, g - 1, g - 0.03, 25.3, 25.45, col('#c3a13a'), 0);
    // From there up to the porch
    for (let i = 0; i < 3; i++)
      k.box(54.6 + i * 0.1, 75.4 - i * 0.1, g - 1, g + 0.3 + i * 0.1, 18, 20.5 - i * 0.42, grey, 0);
    for (const [x, y, a] of [
      [45.5, -24.2, 0],
      [76, -23.4, 0],
      [16, -24.2, 0],
      [-12, -24.2, 0],
      [90.9, 33, -1.57],
      [90.9, 71, -1.57],
    ]) {
      k.place(x, height(x, -y), -y);
      post(k, a);
    }
    for (const [x, y, a] of [
      [78.6, -24.1, -1.57],
      [83.2, -18.6, 0],
      [76.4, -38, -1.57],
      [91.2, -18.4, 3.14],
      [95, -21.8, 1.57],
    ]) {
      k.place(x, height(x, -y), -y);
      signal(k, a);
    }
    k.place(91.7, height(91.7, 10.8), 10.8);
    stop(k);
    for (const [x, y] of [
      [70.6, -37.4],
      [57.2, -37],
    ]) {
      k.place(x, height(x, -y), -y);
      pot(k);
    }
    add(k);
    // The letters of the square, and the blocks beside the church
    const q = new Kit();
    bridge(q, height);
    sign(q, SIGN[0], height(SIGN[0], SIGN[1]), -SIGN[1]);
    K3 = new Kit();
    around(K3, height);
    add(q);
    add(K3);
  }
  const worker = new URL('./shade.worker.js', import.meta.url);
  const castro = shadeBoxes(worker, [
    [[K1.p, K3.p], height, [10, 39.5, -62], [102, 35, 108], 0.6, 0.26],
    [[K2.p], height, [-662, -4, 0], [76, 16, 320], 0.7, 0.06],
  ]);
  await stage(0.75, 'Construyendo las casas…');
  const timber = [];
  function trim(h) {
    if (detailsEnabled && h[3] < 40 && h[3] * h[4] < 420 && Math.min(h[3], h[4]) >= 4) timber.push(timberHouse(h));
  }
  // The town, in squares, so that what is not seen is not drawn
  {
    const by = {};
    for (const [x, y, , l, w, a, h] of [...plan.houses, ...plan.row]) built(x, -y, l, w, a, h + 3);
    built(65, -17, 72, 20, Math.PI / 2, 17);
    // The bridge of Gamboa, with its cars and railings: metres over the water
    for (let i = -4; i < 66; i += 6) {
      const [x, z, a] = spot(i, 0);
      built(x, z, 8, 17, a, 8);
    }
    for (const [x, n, l, w, h] of [
      [110, -12, 24, 14, 12],
      [102, -1, 15, 9, 10],
      [107, 15.4, 28, 24, 11],
      [99, 34.5, 12, 11, 7],
      [100.7, 46.3, 15, 11, 7],
      [110.5, 61, 35, 16, 7],
      [111.5, 78, 37, 17, 11],
      [63.7, 50.5, 16, 15, 8],
      [36, 28, 24, 9, 7],
      [59, 95, 34, 34, 10],
      [20, 8, 13, 39, 9],
      [24, -14.6, 4, 9, 5],
      [17, 44, 7, 32, 6],
      [-9, -6, 44, 26, 8],
      [-7, 20.5, 11, 25, 12],
      [-70, 1, 18, 37, 14],
    ])
      built(x, -n, l, w, 0, h);
    for (const h of plan.houses) {
      if (done(h[0], h[1])) continue;
      const n = Math.hypot(h[0] - 65, h[1]) < 150 || (h[0] > -760 && h[0] < -590 && h[1] > -330 && h[1] < 70);
      if (n) trim(h);
      (by[
        n
          ? 'n' + Math.round(h[0] / 200) + ',' + Math.round(h[1] / 200)
          : Math.round(h[0] / 500) + ',' + Math.round(h[1] / 500)
      ] ||= []).push([h, n]);
    }
    for (const A of Object.values(by)) {
      const k = new Kit();
      for (const [h, n] of A) home(k, random(Math.round(h[0] * 31 + h[1] * 17)), h, n);
      add(k);
    }
  }
  // The squares of Achao, Dalcahue and Chonchi, and the houses of the map around them
  const A1 = AC.achao(isle.height, square.beds),
    A2 = new Kit(),
    D1 = DA.dalcahue(isle.height, lawns.beds),
    D2 = new Kit(),
    C1 = CO.chonchi(isle.height, boxes.beds),
    C2 = new Kit(),
    homes = cottages(S, L, HP, isle.height, h => {
      const [x, y, , l, w, a, e] = h;
      const [M, k, t] = inAchao(x, -y, 5)
        ? [AC, A2, TA]
        : inDalcahue(x, -y, 5)
          ? [DA, D2, TD]
          : inChonchi(x, -y, 5)
            ? [CO, C2, TC]
            : [];
      if (!M) return false;
      if (M.skip(x, y)) return true;
      const c = Math.cos(a) * l * 0.35,
        s = Math.sin(a) * l * 0.35;
      h[2] = Math.min(isle.height(x, -y), isle.height(x + c, -y - s), isle.height(x - c, -y + s));
      // The image, one point every 10 m, mixes the colours of the roofs with the ground
      const g = (h[7] + h[8] + h[9]) / 3;
      for (const i of [7, 8, 9]) h[i] = g + (h[i] - g) * 0.5;
      const known = M.known(x, y);
      if (!known) trim(h);
      home(k, random(Math.round(x * 31 + y * 17)), h, l * w < 420, known?.slice(3), 0.55);
      built(x, -y, l, w, a, e + 3, ...t);
      return true;
    });
  for (const k of [A1.church, A1.k, A2, D1.church, D1.k, D2, C1.church, C1.k, C2]) add(k);
  built(22742, -731, 47, 15.5, Math.PI / 2 - 0.166, 12, ...TA);
  built(22745.5, -752.5, 5, 5, 0, 22, ...TA);
  built(22728, -743, 13, 11.5, Math.PI / 2 - 0.166, 9, ...TA);
  built(9800.8, -11226.7, 38, 17, Math.PI / 2 + 0.325, 13, ...TD);
  built(9807.3, -11211.1, 4, 4, 0, 26, ...TD);
  built(9720.6, -11017.7, 35, 11, -0.943, 9, ...TD);
  built(9743.3, -10998.5, 38, 14, Math.PI / 2, 9, ...TD);
  for (const [x, y, l, w, a, h] of [
    [-976, -15824.7, 48, 18, 0.314, 14],
    [-956.5, -15818.4, 5, 5, 0.314, 26],
    [-972.6, -15793, 25, 18, 0.29, 8],
    [-895, -15775, 28, 15, -0.285, 14],
    [-853, -15786, 34, 17, -0.305, 9],
    [-938, -15774.5, 11, 15, 0, 11],
    [-887, -15838, 48, 14, 0, 9],
    [-960, -15846, 11, 8, 0.93, 8],
    [-837, -15814, 14, 14, 0, 18],
  ])
    built(x, -y, l, w, a, h, ...TC);
  await stage(0.9, 'Calculando las sombras…');
  // --- Shade. Only two boxes fit in the shader, so they follow the camera: the church of Castro and the palafitos, the church of Achao, the church and the market of Dalcahue, or the church and the square of Chonchi
  const islands = shadeBoxes(worker, [
    [[A1.church.p, A1.k.p], height, [22708, 4, -774], [62, 27, 78], 0.6, 0.5],
    [[D1.church.p, D1.k.p], height, [9778, 7, -11252], [46, 28, 58], 0.6, 0.4],
    [[D1.k.p], height, [9698, -1, -11042], [60, 14, 68], 0.6, 0.3],
    [[C1.church.p, C1.k.p], height, [-1006, 36, 15774], [82, 28, 72], 0.6, 0.45],
    [[C1.k.p], height, [-924, 33, 15762], [96, 18, 74], 0.6, 0.45],
  ]);
  const use = (i, s) => {
    L.U['uA' + i].value = s.t;
    L.U['uL' + i].value = s.lo;
    L.U['uS' + i].value = s.size;
  };
  const lod = trees(S, L, [
      ...Ti,
      ...AC.planted(isle.height, square.beds),
      ...DA.planted(isle.height, lawns.beds),
      ...CO.planted(isle.height, boxes),
    ]),
    plant = woods(
      S,
      L,
      WP,
      isle.U,
      isle.height,
      CASTRO,
      lite,
      (x, z) => inAchao(x, z) || inDalcahue(x, z) || inChonchi(x, z),
    ),
    ways = roads(S, L, RP, isle.height, [ACHAO, DALCAHUE, CHONCHI]);
  farms(S, L, sea);
  await stage(0.93, 'Preparando el mar…');
  // --- Water, with a mirror for what stands over it
  const RT = new T.WebGLRenderTarget(lite ? 768 : 1536, lite ? 512 : 1024, {
      type: T.HalfFloatType,
      samples: 4,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    }),
    mir = new T.PerspectiveCamera(),
    MM = new T.Matrix4(),
    // Half floats: phones do not blend between full ones
    zt = new Uint16Array(BOX.c * BOX.r);
  for (let i = 0; i < zt.length; i++) zt[i] = T.DataUtils.toHalfFloat(Zi[i] * 0.02);
  const deep = new T.DataTexture(zt, BOX.c, BOX.r, T.RedFormat, T.HalfFloatType);
  deep.minFilter = deep.magFilter = T.LinearFilter;
  deep.needsUpdate = true;
  // The depth around the islands, to 8 m, in one byte
  const mg = isle.G.mid,
    zb = new Uint8Array(mg.cols * mg.rows);
  for (let i = 0; i < zb.length; i++) zb[i] = Math.min(255, Math.max(0, -isle.Z.mid[i] * 32));
  const shoal = new T.DataTexture(zb, mg.cols, mg.rows, T.RedFormat);
  shoal.minFilter = shoal.magFilter = T.LinearFilter;
  shoal.unpackAlignment = 1;
  shoal.needsUpdate = true;
  const wm = new T.ShaderMaterial({
    uniforms: {
      ...L.U,
      uR: { value: RT.texture },
      uM: { value: MM },
      uK: { value: 0 },
      uD: { value: deep },
      uB: V4(bx),
      uE: { value: shoal },
      uW: { value: streaks },
      uMb: isle.U.uMb,
    },
    vertexShader: `varying vec3 vW;void main(){vW=vec3(position.x+cameraPosition.x,0.,position.z+cameraPosition.z);${L.BEND}}`,
    fragmentShader: `varying vec3 vW;uniform vec3 uSun;uniform float uT,uK;uniform sampler2D uN,uR,uD,uE,uW;uniform mat4 uM;uniform vec4 uB,uMb;${L.SKY}
vec2 sl(vec2 p){return texture2D(uN,p).gb-.502;}
void main(){vec3 V=cameraPosition-vW;float ds=length(V);V/=ds;vec2 p=vW.xz;float t=uT;
 // The mouth of the river is sheltered; the fjord has more wind
 vec2 du=(p-uB.xy)/uB.zw;bool town=du.x>0.&&du.y>0.&&du.x<1.&&du.y<1.;
 float open=town?smoothstep(-560.,-150.,p.x)*.75+.25:1.,gust=smoothstep(.35,.7,texture2D(uN,p/420.+t*.0006).r);open*=.55+.9*gust;
 float f0=1.-smoothstep(40.,260.,ds),f1=1.-smoothstep(260.,1800.,ds),f2=1.-smoothstep(1800.,9000.,ds);
 vec2 n=(sl(p/2.9+vec2(t*.05,t*.035))+sl(p.yx/4.7+vec2(-t*.04,t*.03)).yx)*.20*f0+(sl(p/17.+vec2(t*.018,-t*.012))+sl(p.yx/27.+vec2(t*.012,t*.014)).yx)*.20*f1+sl(p/190.+vec2(t*.003,t*.002))*.14*f2;n*=open;
 vec3 N=normalize(vec3(-n.x,1.,-n.y));float nv=max(dot(N,V),.015);
 // Far away the waves are too small to see, but they still turn part of the water towards the eye. The marks of the wind and the currents come from the image
 vec2 dm=(p-uMb.xy)/uMb.zw,em=min(dm,1.-dm)*uMb.zw;float mark=(texture2D(uW,dm).r-.5)*smoothstep(0.,4000.,min(em.x,em.y))*(1.-.6*f1),slick=.45+mark*1.5,far=1.-f2*f1;nv+=far*(.05+.10*slick);
 float F=.02+.98*pow(1.-min(nv,1.),5.);F=min(F,.86);
 vec3 r=reflect(-V,N);r.y=abs(r.y)+.01+far*(.05+.12*slick);vec3 sky=skyc(normalize(r));
 vec4 q=uM*vec4(vW,1.);vec2 u=q.xy/q.w;vec2 off=vec2(n.x*.5,n.y*1.6)*(.55+.45*f1);vec3 m=sky;if(uK>0.){vec2 w=clamp(u+off*vec2(.32,.32),.002,.998);m=mix(sky,textureLod(uR,w,mix(1.2,2.2,open)*smoothstep(600.,60.,ds)+.4).rgb,uK);}
 float d=8.;if(town)d=max(-texture2D(uD,du).r,0.);else if(dm.x>0.&&dm.y>0.&&dm.x<1.&&dm.y<1.){vec2 e=max(uB.xy-p,p-uB.xy-uB.zw);d=texture2D(uE,dm).r*8.*mix(1.,3.,smoothstep(0.,400.,max(e.x,e.y)));}
 vec3 body=mix(vec3(.040,.046,.030),vec3(.010,.028,.030),smoothstep(.5,6.,d));vec3 bed=vec3(.085,.075,.05)*exp(-d*1.3);
 vec3 h=normalize(V+uSun);float sh=mix(700.,120.,smoothstep(150.,5000.,ds)),gl=pow(max(dot(N,h),0.),sh)*sh*.006;
 vec3 c=(body+bed)*1.5+m*F+max(mark,-.3)*vec3(.06,.075,.08)+vec3(1.,.86,.66)*min(gl,3.)*(.15+F*2.);
 float al=mix(clamp(.42+d*1.6,0.,1.),1.,F);
 gl_FragColor=vec4(fog(c,vW),al);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`,
    transparent: true,
  });
  // Rings around the camera, out to the horizon, so that the sea follows the curve of the Earth
  const wg = new T.BufferGeometry();
  {
    const P = [0, 0, 0],
      I = [],
      n = 96,
      k = 64;
    for (let i = 0; i < k; i++)
      for (let j = 0; j < n; j++) {
        const q = 60 * (230000 / 60) ** (i / (k - 1)),
          t = (j / n) * 2 * Math.PI,
          a = 1 + i * n + j,
          b = 1 + i * n + ((j + 1) % n);
        P.push(Math.sin(t) * q, 0, Math.cos(t) * q);
        i ? I.push(a - n, a, b - n, b - n, a, b) : I.push(0, a, b);
      }
    wg.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    wg.setIndex(I);
  }
  const water = new T.Mesh(wg, wm);
  water.frustumCulled = false;
  water.renderOrder = 5;
  S.add(water);
  const plane = new T.Plane(),
    clip = new T.Vector4(),
    qv = new T.Vector4();
  // Draws the scene seen from under the water
  const mirror = () => {
    const e = cam.position,
      on = e.y < 700 ? 1 - Math.min(1, Math.max(0, (e.y - 350) / 350)) : 0;
    wm.uniforms.uK.value = on;
    if (!on) return;
    mir.fov = cam.fov;
    mir.aspect = cam.aspect;
    mir.near = cam.near;
    mir.far = cam.far;
    mir.updateProjectionMatrix();
    mir.position.set(e.x, -e.y, e.z);
    const d = cam.getWorldDirection(new T.Vector3());
    mir.up.set(0, 1, 0);
    mir.lookAt(e.x + d.x, -e.y - d.y, e.z + d.z);
    mir.updateMatrixWorld();
    // three.js looks at the scene through the mirrored camera, so left and right are not swapped: the same point of the water has the same place in both pictures
    MM.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(mir.projectionMatrix)
      .multiply(mir.matrixWorldInverse);
    // The near plane is the water, a little below
    plane
      .setFromNormalAndCoplanarPoint(new T.Vector3(0, 1, 0), new T.Vector3(0, -0.03, 0))
      .applyMatrix4(mir.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const P = mir.projectionMatrix.elements;
    qv.set((Math.sign(clip.x) + P[8]) / P[0], (Math.sign(clip.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
    clip.multiplyScalar(2 / clip.dot(qv));
    P[2] = clip.x;
    P[6] = clip.y;
    P[10] = clip.z + 1;
    P[14] = clip.w;
    water.visible = false;
    const need = R.shadowMap.needsUpdate;
    R.setRenderTarget(RT);
    R.clear();
    R.render(S, mir);
    R.setRenderTarget(null);
    water.visible = true;
    void need;
  };
  const to = new T.Vector3();
  let fresh = false,
    drawn = 0;
  await stage(0.95, 'Preparando la vista…');
  // The graphics programs are made before the first picture, for the screen and for the mirror, without freezing the page
  await R.compileAsync(S, cam);
  R.setRenderTarget(RT);
  await R.compileAsync(S, cam);
  R.setRenderTarget(null);
  const detail = detailsEnabled
    ? sectors({
        T,
        S,
        cam,
        material: new T.MeshLambertMaterial(),
        houses: timber,
        lite,
        workerURL: new URL('./detail.worker.js', import.meta.url),
        limit: (lite ? 4 : 10) * 1e6,
        invalidate: () => {
          fresh = true;
        },
      })
    : null;
  const dim = [...(await castro), ...(await islands)];
  progress(0.99);
  return {
    background: background(tasks, lite, cam, R),
    T,
    cam,
    ground,
    top,
    height,
    R,
    scene: S,
    detail,
    time(t) {
      L.U.uT.value = t;
    },
    resize(w, h) {
      R.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    },
    // Are there trees still to plant?
    get busy() {
      return plant.busy || !!detail?.pending;
    },
    get shadowDue() {
      return fresh && performance.now() - drawn > 300;
    },
    shot(p, t, f) {
      cam.position.set(...p);
      cam.lookAt(to.set(...t));
      const d = cam.position.distanceTo(to);
      cam.near = Math.min(60, Math.max(0.4, Math.min(d, p[1] - ground(p[0], p[2])) * 0.12));
      cam.fov = f;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      light(to, d);
      const e = cam.position,
        px = (2 * Math.tan((f * Math.PI) / 360)) / R.domElement.height;
      const town = e.x > 16000 ? 1 : e.z < -7000 && e.x > 5000 ? 2 : e.z > 9000 ? 3 : 0;
      use(0, dim[[0, 0, 3, 5][town]]);
      use(1, dim[[1, 2, 4, 6][town]]);
      detail?.update();
      lod(e);
      isle.lod(e, px);
      // New trees bring their shadows, not more than three times a second
      fresh = plant(e) || fresh;
      const now = performance.now();
      if (fresh && now - drawn > 300) {
        R.shadowMap.needsUpdate = true;
        fresh = false;
        drawn = now;
      }
      homes(e, 3 / px);
      ways(e, 2.6 / px);
      mirror();
      R.render(S, cam);
    },
  };
}
