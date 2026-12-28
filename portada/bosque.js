// The forest. One tree for each wooded cell of 10 m, in squares of 320 m that are planted when the camera comes near: from chiloe/land.js. The trees of the map each have a place of their own: trees.bin, in squares of 400 m.
// A crown is a few lumps of leaves. The shader cuts holes between the leaves and moves the light from one lump to the next
const crown = (T, lumps, det, trunk) => {
  let P = [],
    N = [],
    O = [];
  for (const [x, y, z, r, f] of lumps) {
    const g = new T.IcosahedronGeometry(1, det),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i),
        b = p.getY(i),
        c = p.getZ(i),
        k = 0.72 + 0.62 * Math.abs(Math.sin(a * 5.1 + y * 9 + c * 3.3) * Math.cos(b * 6.7 - x * 7));
      P.push(x + a * r * k, y + b * r * f * k, z + c * r * k);
      // Light as if the whole crown were one round thing, with a part of each lump
      const n = new T.Vector3(a * 0.75 + x * 0.9, b * 0.75 + (y - 0.55) * 1.1 + 0.12, c * 0.75 + z * 0.9).normalize();
      N.push(n.x, n.y, n.z);
      // How deep inside the crown: the under side is dark
      O.push(Math.min(1, Math.max(0.18, 0.5 + 0.42 * b + 0.55 * (y - 0.6))));
    }
  }
  if (trunk) {
    const g = new T.CylinderGeometry(0.018, 0.034, 0.62, 5, 1, true).toNonIndexed(),
      p = g.attributes.position,
      n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      P.push(p.getX(i) + 0.05 * p.getY(i), p.getY(i) + 0.27, p.getZ(i));
      N.push(n.getX(i), n.getY(i), n.getZ(i));
      O.push(-1);
    }
  }
  // Triangles share their corners, so the graphics card works out each corner once instead of six times
  const I = [],
    at = new Map(),
    V = [[], [], []];
  for (let i = 0; i < O.length; i++) {
    const v = [...P.slice(i * 3, i * 3 + 3), ...N.slice(i * 3, i * 3 + 3), O[i]],
      k = v.map(u => Math.round(u * 1e4)).join();
    if (!at.has(k)) {
      at.set(k, V[2].length);
      V[0].push(...v.slice(0, 3));
      V[1].push(...v.slice(3, 6));
      V[2].push(v[6]);
    }
    I.push(at.get(k));
  }
  [P, N, O] = V;
  const q = new T.BufferGeometry();
  q.setIndex(I);
  q.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  q.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  q.setAttribute('oc', new T.Float32BufferAttribute(O, 1));
  return q;
};
const PINE = [
    [0.02, 0.8, 0.03, 0.22, 0.85],
    [0.24, 0.64, 0.1, 0.24, 0.75],
    [-0.22, 0.66, 0.15, 0.25, 0.8],
    [0.05, 0.6, -0.26, 0.26, 0.8],
    [-0.16, 0.45, -0.12, 0.3, 0.8],
    [0.17, 0.42, 0.24, 0.25, 0.75],
    [-0.05, 0.38, 0.3, 0.2, 0.8],
  ],
  ROUND = [
    [0.03, 0.78, 0.02, 0.23, 0.85],
    [0.22, 0.62, 0.12, 0.24, 0.85],
    [-0.2, 0.64, -0.14, 0.25, 0.85],
    [0.02, 0.58, -0.26, 0.23, 0.85],
    [-0.12, 0.52, 0.24, 0.25, 0.85],
    [0.2, 0.36, -0.1, 0.27, 0.8],
    [-0.24, 0.34, 0.06, 0.25, 0.8],
    [0.05, 0.3, 0.2, 0.25, 0.8],
  ];
export function createWoods({ S, T, patch, height, lite, inside, U, G }, { head: g, r }, own, ex) {
  const b = r.raw((g.rows * g.cols) / 4, 1),
    w = g.cols / 4,
    Q = 32,
    FULL = lite ? 1900 : 4600;
  for (let i = w; i < b.length; i++) b[i] ^= b[i - w];
  const kind = (i, j) =>
    i < 0 || j < 0 || i >= g.rows || j >= g.cols ? 0 : (b[i * w + (j >> 2)] >> ((j & 3) * 2)) & 3;
  const round = [
      crown(T, PINE, 1, true),
      crown(T, ROUND, 1, false),
      crown(
        T,
        [
          [0.08, 0.6, 0.05, 0.4, 0.9],
          [-0.12, 0.38, -0.1, 0.44, 0.85],
        ],
        0,
        false,
      ),
    ],
    // Conifers: narrow, in floors. Palms: leaves on top of a long trunk
    SPIRE = [
      [0, 0.9, 0, 0.09, 1.3],
      [0.03, 0.74, 0.02, 0.17, 0.9],
      [-0.03, 0.57, 0.03, 0.24, 0.8],
      [0.03, 0.4, -0.03, 0.31, 0.7],
      [-0.02, 0.24, 0.02, 0.37, 0.6],
    ],
    PALM = [
      [0, 0.9, 0, 0.2, 0.55],
      [0.2, 0.84, 0.08, 0.2, 0.4],
      [-0.18, 0.84, 0.12, 0.2, 0.4],
      [0.02, 0.84, -0.22, 0.2, 0.4],
    ],
    sets = [
      round,
      [crown(T, SPIRE, 1, true), crown(T, SPIRE, 0, false), crown(T, SPIRE.slice(1, 4), 0, false)],
      [crown(T, PALM, 1, true), crown(T, PALM, 0, true), crown(T, PALM, 0, true)],
    ],
    uR = { value: FULL },
    uEye = { value: new T.Vector3() },
    // wide, high, a number of its own
    v = 'attribute vec3 aP;attribute vec3 aS;attribute float oc;uniform float uR;uniform vec3 uEye;',
    pos =
      'float fd=1.-smoothstep(uR*.80,uR,length(aP-uEye));float tc=cos(aS.z*40.),ts=sin(aS.z*40.);wq.xz=mat2(tc,ts,-ts,tc)*wq.xz;gn.xz=mat2(tc,ts,-ts,tc)*gn.xz;wq.xyz=wq.xyz*vec3(aS.x*2.,aS.y,aS.x*2.)*fd+aP;',
    m = patch(
      new T.MeshLambertMaterial(),
      {
        v: v + 'uniform sampler2D uN,uMid;uniform vec4 uMb;varying vec3 vT;varying float vO;varying vec3 vL;',
        pos: 'vL=wq.xyz;' + pos,
        vm: 'vec3 im=textureLod(uMid,(aP.xz-uMb.xy)/uMb.zw,1.).rgb;im.b=min(im.b,im.g*.5);float gv=texture2D(uN,aP.xz/210.).r*.6+texture2D(uN,aP.zx/67.).r*.4;vT=mix(im*vec3(1.25,1.25,1.05),mix(vec3(.030,.056,.018),vec3(.056,.098,.026),fract(aS.z*7.3)),.5)*(.70+aS.z*.60)*mix(vec3(.80,.90,.95),vec3(1.16,1.10,.86),smoothstep(.34,.64,gv));vO=oc;',
        f: 'varying vec3 vT;varying float vO;varying vec3 vL;',
        col: `float dc=length(vW-cameraPosition);if(vO<0.)diffuseColor.rgb=vec3(.085,.072,.058);else{float tn=texture2D(uN,vW.xz/7.+vW.y/9.).r,lf=texture2D(uN,(vW.xz+vW.yx*.7)/2.3).r,nr=1.-smoothstep(60.,420.,dc);
vec3 V=normalize(cameraPosition-vW);float rim=abs(dot(normalize(vG),V));float lg=texture2D(uN,(vW.zx+vW.yz*.6)/.83).r;lf=lf*.55+lg*.45;if(lf<mix(0.,.62-.30*smoothstep(.0,.65,rim),nr))discard;
diffuseColor.rgb=vT*(.45+.75*tn+1.6*(lf-.45)*nr)*mix(.32,1.25,vO);}`,
        nor: 'vec3 tg=(texture2D(uN,vW.xz/3.1+vW.y/4.1).gbr-.5)*vec3(1.6,.9,1.6)*(1.-smoothstep(300.,1600.,dc))+(texture2D(uN,(vW.zx+vW.yz*.6)/1.7).gbr-.5)*vec3(2.,1.2,2.)*(1.-smoothstep(60.,420.,dc));normal=normalize((viewMatrix*vec4(normalize(normalize(vG)+tg),0.)).xyz);',
        // Leaves let some light through
        em: 'if(vO>=0.){float bk=pow(max(dot(normalize(vW-cameraPosition),uSun),0.),2.);outgoingLight+=diffuseColor.rgb*vec3(1.1,1.2,.4)*bk*.5;}',
      },
      { uR, uEye, uMid: ex.uMid, uMb: ex.uMb },
    ),
    dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  m.side = T.DoubleSide;
  dm.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uR, uEye });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + v)
      .replace(
        '#include <project_vertex>',
        `vec4 wq=vec4(transformed,1.);vec3 gn=vec3(0.,1.,0.);${pos}\nvec4 mvPosition=viewMatrix*wq;gl_Position=projectionMatrix*mvPosition;`,
      );
  };
  const hs = (a, c) => {
    let h = Math.imul(a, 374761393) ^ Math.imul(c, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const group = (P, A, set = 0) => {
    const a = new T.InstancedBufferAttribute(P, 3),
      c = new T.InstancedBufferAttribute(A, 3),
      box = new T.Box3().setFromBufferAttribute(a),
      t = {
        G: sets[set].map(s => {
          const e = new T.InstancedBufferGeometry();
          for (const k in s.attributes) e.setAttribute(k, s.attributes[k]);
          e.setIndex(s.index);
          e.setAttribute('aP', a);
          e.setAttribute('aS', c);
          e.instanceCount = P.length / 3;
          e.boundingSphere = box.getBoundingSphere(new T.Sphere());
          e.boundingSphere.radius += 20;
          return e;
        }),
      };
    t.o = new T.Mesh(t.G[1], m);
    t.o.customDepthMaterial = dm;
    t.o.castShadow = t.o.receiveShadow = true;
    S.add(t.o);
    return t;
  };
  const plant = (I, J) => {
    const P = [],
      A = [];
    for (let i = I * Q; i < I * Q + Q; i++)
      for (let j = J * Q; j < J * Q + Q; j++) {
        const k = kind(i, j);
        if (!k) continue;
        const e = hs(i, j);
        if (k === 2 && e > 0.7) continue;
        const x = g.x0 + (j + 0.5 + (hs(j, i) - 0.5) * 0.9) * g.step,
          z = g.z0 + (i + 0.5 + (hs(i + 9, j + 5) - 0.5) * 0.9) * g.step;
        const f = hs(i + 77, j + 31),
          h = k === 3 ? 6.5 + 8 * f + 9 * f ** 6 : k === 2 ? 4 + 5 * f : 1.2 + 1.8 * f;
        P.push(x, height(x, z) - 0.5, z);
        A.push(k === 3 ? 5.2 + 2.4 * e : k === 2 ? 2.8 + h * 0.2 : h, h, hs(i + 3, j + 91));
      }
    return P.length ? group(new Float32Array(P), new Float32Array(A)) : {};
  };
  const live = new Map(),
    side = Q * g.step;
  // The trees of the map and of the gardens. t: 0 round, 1 conifer, 2 palm
  const SQ = 400,
    squares = new Map();
  {
    const { head, r } = own,
      n = head.tiles.reduce((a, t) => a + t[0], 0),
      x = r.diff(n, 2),
      z = r.diff(n, 2),
      h = r.raw(n, 1),
      t = r.raw(n, 1);
    let e = 0;
    for (const [k, X, Z] of head.tiles) {
      squares.set(X + ',' + Z, { X, Z, x, z, h, t, a: e, b: e + k });
      e += k;
    }
  }
  const garden = q => {
    const L = [0, 1, 2].map(() => [[], []]);
    for (let i = q.a; i < q.b; i++) {
      // The light page leaves out one in three of the small ones
      if (lite && q.h[i] < 42 && i % 3 === 0) continue;
      const X = q.X + q.x[i] / 20,
        Z = q.Z + q.z[i] / 20,
        h = q.h[i] / 6,
        t = q.t[i],
        u = hs(i, 7),
        [P, A] = L[t];
      P.push(X, height(X, Z) - 0.2, Z);
      A.push(t ? Math.min(h * 0.42, 7) : Math.min(1.5 + h * 0.31, 7) * (0.8 + 0.4 * u), h, u);
    }
    return L.map(([P, A], t) => (P.length ? group(new Float32Array(P), new Float32Array(A), t) : {}));
  };
  const step = (p, fov) => {
    uEye.value.copy(p);
    // From high up the image of the ground shows the forest better than millions of trees
    const alt = Math.max(0, p.y - height(p.x, p.z)),
      REACH = FULL * Math.min(1, Math.max(0, (1900 - alt) / 1100));
    uR.value = Math.max(1, REACH);
    let fresh = false;
    const I0 = Math.floor((p.z - g.z0) / side),
      J0 = Math.floor((p.x - g.x0) / side),
      up = Math.max(0, p.y - height(p.x, p.z)),
      R = up < REACH ? Math.sqrt(REACH ** 2 - up ** 2) : 0,
      n = Math.ceil(R / side),
      want = [];
    for (let i = -n; i <= n; i++)
      for (let j = -n; j <= n; j++) {
        const d = Math.hypot(g.x0 + (J0 + j + 0.5) * side - p.x, g.z0 + (I0 + i + 0.5) * side - p.z);
        if (R && d < R + side * 0.7) want.push([d, I0 + i, J0 + j]);
      }
    for (const [k, q] of squares) {
      const d = Math.hypot(q.X + SQ / 2 - p.x, q.Z + SQ / 2 - p.z);
      if (R && d < R + SQ * 0.7) want.push([d, 1e7, k]);
    }
    want.sort((a, c) => a[0] - c[0]);
    // A few milliseconds of planting in each picture
    const t0 = performance.now(),
      first = !live.size,
      keep = new Set();
    step.busy = false;
    for (const [d, i, j] of want) {
      const q = i > 1e6 ? j : i * 4096 + j;
      keep.add(q);
      let t = live.get(q);
      if (!t) {
        if (!first && performance.now() - t0 > 5) {
          step.busy = true;
          continue;
        }
        live.set(q, (t = i > 1e6 ? garden(squares.get(j)) : [plant(i, j)]));
        fresh ||= t.some(v => v.o);
      }
      const e = (Math.hypot(d, up) * fov) / 30;
      for (const v of t) if (v.o) v.o.geometry = v.G[e < (lite ? 200 : 380) ? 0 : e < (lite ? 600 : 800) ? 1 : 2];
    }
    for (const [q, t] of live)
      if (!keep.has(q)) {
        for (const v of t) {
          if (!v.o) continue;
          S.remove(v.o);
          for (const e of v.G) {
            // The shape is shared: only the copies go
            for (const k of ['position', 'normal', 'oc']) e.deleteAttribute(k);
            e.setIndex(null);
            e.dispose();
          }
        }
        live.delete(q);
      }
    return fresh;
  };
  return step;
}
