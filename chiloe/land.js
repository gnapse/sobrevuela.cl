import { vegetation } from '../portada/vegetacion.js';
import { rainforest as wet } from '../portada/templado.js';
// The landscape around Castro: 50 by 46 km of the island and its channels, and the horizon. Made by land.py.
// Ground in tiles with levels of detail, trees only near the camera, and every house as a copy of one shape.
import * as T from 'three';
import { rainforest } from '../portada/paisaje.js';
import { detailsEnabled } from '../portada/detalle.js';
import { col, random } from '../portada/color.js';
import { Kit } from '../portada/kit.js';
const N = 64; // cells on a side of a tile
// patches: pieces with their edges on the grid, made even by hand for the squares, each with its own painted ground: { x0, z0, w, h, level, map, edge }. edge: metres to blend with the land around
export function land(S, L, { head, r }, { mid, far }, castro, lite, patches) {
  const G = {},
    Z = {};
  for (const k of ['mid', 'far']) {
    const g = (G[k] = head[k]);
    g.w = (g.cols - 1) * g.step;
    g.h = (g.rows - 1) * g.step;
    Z[k] = r.grid(g.rows, g.cols, g.unit);
  }
  const inside = (g, x, z, m = 0) => x > g.x0 + m && x < g.x0 + g.w - m && z > g.z0 + m && z < g.z0 + g.h - m;
  const at = (k, x, z) => {
    const g = G[k],
      a = Z[k],
      w = g.cols,
      c = (x - g.x0) / g.step,
      e = (z - g.z0) / g.step,
      j = Math.min(w - 2, Math.max(0, Math.floor(c))),
      i = Math.min(g.rows - 2, Math.max(0, Math.floor(e))),
      u = Math.min(1, Math.max(0, c - j)),
      v = Math.min(1, Math.max(0, e - i)),
      q = i * w + j;
    // The two triangles of the cell, as they are drawn
    return u + v < 1
      ? a[q] + (a[q + 1] - a[q]) * u + (a[q + w] - a[q]) * v
      : a[q + w + 1] + (a[q + w] - a[q + w + 1]) * (1 - u) + (a[q + 1] - a[q + w + 1]) * (1 - v);
  };
  const wild = (x, z) => at(inside(G.mid, x, z) ? 'mid' : 'far', x, z),
    height = (x, z) => {
      const y = wild(x, z);
      for (const p of patches)
        if (inside(p, x, z)) {
          const e = Math.min(x - p.x0, p.x0 + p.w - x, z - p.z0, p.z0 + p.h - z) / (p.edge ?? 40),
            k = e < 1 ? e * e * (3 - 2 * e) : 1;
          return y + (p.level(x, z, y) - y) * k;
        }
      return y;
    };
  // --- Ground
  // uR: how far the trees go
  const V4 = g => ({ value: new T.Vector4(g.x0, g.z0, g.w, g.h) }),
    U = {
      uR: { value: lite ? 3000 : 6000 },
      uMid: { value: mid },
      uFar: { value: far },
      uMb: V4(G.mid),
      uFb: V4(G.far),
    },
    soil = (def, extra) => {
      const m = new T.MeshStandardMaterial({ roughness: 0.96 });
      m.defines = { ...m.defines, ...def };
      return L.patch(
        m,
        {
          v: 'attribute vec3 nrm;',
          vm: 'vNormal=normalMatrix*normal;',
          ao: 'reflectedLight.directSpecular*=.25;reflectedLight.indirectSpecular*=.4;',
          f: 'uniform float uR;uniform sampler2D uMid,uFar,uPa;uniform vec4 uMb,uFb,uPb;float lake=0.;',
          col: `float dc=length(vW-cameraPosition);vec4 g4=texture2D(uFar,(vW.xz-uFb.xy)/uFb.zw);
#ifdef MID
{vec2 u=(vW.xz-uMb.xy)/uMb.zw,e=min(u,1.-u)*uMb.zw;vec4 m4=texture2D(uMid,u);g4=vec4(mix(g4.rgb,m4.rgb,smoothstep(40.,900.,min(e.x,e.y))),m4.a);}
#endif
vec3 gc=g4.rgb;lake=smoothstep(.35,.65,(1.-g4.a)*2.);
float n1=texture2D(uN,vW.xz/310.).r-.5,n2=texture2D(uN,vW.zx/71.).r-.5,n3=texture2D(uN,mat2(.8,.6,-.6,.8)*vW.xz/23.).r-.5,n4=texture2D(uN,mat2(.3,-.95,.95,.3)*vW.xz/6.3).r-.5;
float dk=smoothstep(.075,.035,gc.g),wd=1.-smoothstep(.060,.085,gc.g),gr=smoothstep(.02,.4,(gc.g-max(gc.b,gc.r))/max(gc.g,.01)),nr=1.-smoothstep(500.,3500.,dc),nn=1.-smoothstep(120.,900.,dc);
gc*=1.+n1*.22+n2*.26*nr+n3*mix(.30,.75,dk)*nr+n4*mix(.35,.8,dk)*nn;
// In the towns the image has the colour of the roofs: near the houses the ground is grey
float ct=clamp((1.-g4.a)*7.3,0.,1.)*(1.-lake);gc=mix(gc,mix(vec3(dot(gc,vec3(.3,.5,.2)))*vec3(1.,.97,.9),vec3(.16,.155,.14),.5)*(.85+.5*n3),ct*(1.-.6*gr)*(1.-smoothstep(1800.,4500.,dc)));
// Rock and mud at the shore, dark where the tide has been
float sh=smoothstep(1.2,.1,vW.y);gc=mix(gc,vec3(.13,.115,.09)*(1.+n3),sh*.55*(1.-smoothstep(1500.,6000.,dc)));gc*=1.-.4*smoothstep(.5,.05,vW.y)*(1.-smoothstep(3000.,9000.,dc));
// Under the trees, and where they are too far to be drawn, the colour of their tops with the shade between them
gc=mix(gc,mix(gc,vec3(.040,.066,.022),.35)*(.80+.9*n3*nr)*mix(1.,.82,smoothstep(uR*.7,uR,dc)),wd*(1.-lake));gc=mix(vec3(dot(gc,vec3(.3,.6,.1))),gc,1.14)*1.16;
#ifdef PATCH
{vec2 u=(vW.xz-uPb.xy)/uPb.zw,e=min(u,1.-u)*uPb.zw;vec3 q=texture2D(uPa,u).rgb;float g=smoothstep(.02,.3,(q.g-max(q.b,q.r))/max(q.g,.01)),c=texture2D(uN,mat2(.8,.6,-.6,.8)*vW.xz/2.3).r,w=1.-smoothstep(60.,300.,dc);
q*=mix(1.,.55+.9*c,g*w*.8)*(1.+(1.-g)*w*(texture2D(uN,vW.xz/1.3).a-.5)*.16);gc=mix(gc,q,smoothstep(0.,16.,min(e.x,e.y)));}
#endif
diffuseColor.rgb=gc;`,
          nor: `{vec2 g=((texture2D(uN,vW.xz/71.).gb-.5)*.30+(texture2D(uN,mat2(.8,.6,-.6,.8)*vW.xz/23.).gb-.5)*.55*(.35+dk))*nr+(texture2D(uN,vW.xz/7.).gb-.5)*.5*nn;g*=1.-lake;normal=normalize((viewMatrix*vec4(normalize(normalize(vG)-vec3(g.x,0.,g.y)),0.)).xyz);}`,
          // As the water of the sea in scene.js: half of lake Huillinco is drawn there, and the join must not show
          em: 'if(lake>.01){vec3 V=normalize(cameraPosition-vW);float lf=smoothstep(260.,1800.,dc);vec2 q=(texture2D(uN,vW.xz/41.+uT*.012).gb+texture2D(uN,vW.zx/23.-uT*.016).gb-1.)*.08;vec3 n=normalize(vec3(-q.x,1.,-q.y));float F=min(.02+.98*pow(1.-min(max(dot(n,V),.015)+lf*.095,1.),5.),.86);vec3 rr=reflect(-V,n);rr.y=abs(rr.y)+.01+lf*.104;outgoingLight=mix(outgoingLight,vec3(.015,.042,.045)+skyc(normalize(rr))*F,lake);}',
        },
        { ...U, ...extra },
      );
    },
    index = s => {
      const I = [],
        w = N + 1,
        e = w * w;
      for (let i = 0; i < N; i += s)
        for (let j = 0; j < N; j += s) {
          const a = i * w + j,
            b = a + s,
            d = a + s * w;
          I.push(a, d, b, b, d, d + s);
        }
      // A skirt hides the cracks between levels of detail
      for (const [f, flip] of [
        [i => [i, e + i], 0],
        [i => [N * w + i, e + w + i], 1],
        [i => [i * w, e + 2 * w + i], 1],
        [i => [i * w + N, e + 3 * w + i], 0],
      ])
        for (let i = 0; i < N; i += s) {
          const [a, b] = f(i),
            [c, d] = f(i + s);
          flip ? I.push(a, b, c, c, b, d) : I.push(a, c, b, c, d, b);
        }
      return new T.BufferAttribute(new Uint16Array(I), 1);
    },
    BI = [1, 2, 4, 8].map(index),
    tiles = [],
    free = function () {
      this.array = null;
    };
  const tile = (g, h, c0, r0, hole, k_) => {
    const w = N + 1,
      e = w * w,
      n = e + 4 * w,
      P = new Float32Array(n * 3),
      Q = new Int16Array(n * 4),
      s = g.step;
    const put = (i, c, r, d) => {
      const x = g.x0 + Math.min(g.cols - 1, c0 + c) * s,
        z = g.z0 + Math.min(g.rows - 1, r0 + r) * s;
      P[i * 3] = x;
      P[i * 3 + 1] =
        h(c0 + c, r0 + r) -
        d -
        (inside(hole, x, z, s * 0.6) ? s * 4 : k_ && patches.some(p => inside(p, x, z, 1)) ? 4 : 0);
      P[i * 3 + 2] = z;
      const a = (h(c0 + c - 1, r0 + r) - h(c0 + c + 1, r0 + r)) / (2 * s),
        b = (h(c0 + c, r0 + r - 1) - h(c0 + c, r0 + r + 1)) / (2 * s),
        l = 32767 / Math.hypot(a, b, 1);
      Q[i * 4] = a * l;
      Q[i * 4 + 1] = l;
      Q[i * 4 + 2] = b * l;
    };
    for (let i = 0; i < w; i++) for (let j = 0; j < w; j++) put(i * w + j, j, i, 0);
    for (let i = 0; i < w; i++) {
      put(e + i, i, 0, s * 2);
      put(e + w + i, i, N, s * 2);
      put(e + 2 * w + i, 0, i, s * 2);
      put(e + 3 * w + i, N, i, s * 2);
    }
    const q = new T.BufferGeometry();
    q.setAttribute('position', new T.BufferAttribute(P, 3));
    q.setAttribute('normal', new T.BufferAttribute(Q, 4, true));
    q.computeBoundingSphere();
    return q;
  };
  for (const [k, hole] of [
    ['mid', castro],
    ['far', G.mid],
  ]) {
    const g = G[k],
      a = Z[k],
      m = soil(k === 'mid' ? { MID: 1 } : {}),
      h = (c, r) => a[Math.min(g.rows - 1, Math.max(0, r)) * g.cols + Math.min(g.cols - 1, Math.max(0, c))];
    for (let i = 0; i + 1 < g.rows; i += N)
      for (let j = 0; j + 1 < g.cols; j += N) {
        const x = g.x0 + j * g.step,
          z = g.z0 + i * g.step,
          s = N * g.step;
        if (inside(hole, x, z, g.step) && inside(hole, x + s, z + s, g.step)) continue;
        // Nothing to draw under the open sea
        let top = -99;
        for (let r = 0; r <= N; r += 1) for (let c = 0; c <= N; c += 1) top = Math.max(top, h(j + c, i + r));
        if (top < -6) continue;
        const q = tile(g, h, j, i, hole, k === 'mid');
        for (const n in q.attributes) q.attributes[n].onUpload(free);
        const G4 = BI.map(ix => {
            const b = new T.BufferGeometry();
            for (const n in q.attributes) b.setAttribute(n, q.attributes[n]);
            b.setIndex(ix);
            b.boundingSphere = q.boundingSphere;
            return b;
          }),
          o = new T.Mesh(G4[0], m);
        o.receiveShadow = true;
        o.castShadow = k === 'mid';
        S.add(o);
        // Next to Castro it stays fine, so that there is no gap
        const by =
          k === 'mid' &&
          inside(
            { x0: x - 200, z0: z - 200, w: s + 400, h: s + 400 },
            Math.min(Math.max(x + s / 2, hole.x0), hole.x0 + hole.w),
            Math.min(Math.max(z + s / 2, hole.z0), hole.z0 + hole.h),
          );
        tiles.push({ by, o, G4, s: g.step, c: q.boundingSphere.center, r: q.boundingSphere.radius });
      }
  }
  // The patches, with a point every metre, a little over the ground at their edges
  for (const patch of patches) {
    const c = patch.w + 1,
      n = patch.h + 1,
      P = new Float32Array(c * n * 3),
      Q = new Float32Array(c * n * 3),
      I = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < c; j++) {
        const x = patch.x0 + Math.min(patch.w - 0.01, Math.max(0.01, j)),
          z = patch.z0 + Math.min(patch.h - 0.01, Math.max(0.01, i)),
          e = Math.min(j, i, c - 1 - j, n - 1 - i),
          a = height(x - 1, z) - height(x + 1, z),
          b = height(x, z - 1) - height(x, z + 1),
          l = Math.hypot(a, 2, b),
          o = i * c + j;
        P.set([x, height(x, z) + 0.12 * Math.max(0, 1 - e / 24), z], o * 3);
        Q.set([a / l, 2 / l, b / l], o * 3);
        if (i + 1 < n && j + 1 < c) I.push(o, o + c, o + 1, o + 1, o + c, o + c + 1);
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(P, 3));
    g.setAttribute('normal', new T.BufferAttribute(Q, 3));
    g.setIndex(I);
    const m = soil({ MID: 1, PATCH: 1 }, { uPa: { value: patch.map }, uPb: V4(patch) }),
      o = new T.Mesh(g, m);
    m.polygonOffset = true;
    m.polygonOffsetFactor = -1;
    m.polygonOffsetUnits = -4;
    o.castShadow = o.receiveShadow = true;
    S.add(o);
  }
  return {
    height,
    G,
    Z,
    U,
    // Points about two pixels apart on the screen are enough
    lod(p, px) {
      for (const t of tiles) {
        const e = (t.s * (lite ? 0.6 : 1)) / (Math.max(1, t.c.distanceTo(p) - t.r) * px);
        t.o.geometry = t.G4[t.by || e > 2.2 ? 0 : e > 1.1 ? 1 : e > 0.55 ? 2 : 3];
      }
    },
  };
}
// --- Trees. One for each wooded cell of 10 m, in squares of 320 m that are planted when the camera comes near. Their colour is the one of the image under them
export function woods(S, L, { head: g, kind, available }, U, height, castro, lite, bare) {
  const Q = 32,
    REACH = U.uR.value;

  // A crown: rings of five or eight points, uneven
  const crown = (n, rings) => {
    const P = [],
      I = [];
    rings.forEach(([y, q], k) => {
      for (let i = 0; i < n; i++) {
        const a = ((i + (k % 2) / 2) / n) * 2 * Math.PI,
          u = q * (0.86 + 0.28 * Math.abs(Math.sin(i * 7.3 + k * 4.1)));
        P.push(Math.cos(a) * u, y + 0.07 * Math.sin(i * 5.1 + k * 2.7), Math.sin(a) * u);
        const o = k * n + i,
          e = k * n + ((i + 1) % n);
        if (k + 1 < rings.length)
          k % 2
            ? I.push(o, o + n, e, e, o + n, k * n + n + ((i + 1) % n))
            : I.push(o, o + n, e, e, o + n, k * n + n + ((i + 1) % n));
        else I.push(o, rings.length * n, e);
      }
    });
    P.push(0, 1, 0);
    const q = new T.BufferGeometry(),
      N1 = [];
    for (let i = 0; i < P.length; i += 3) {
      const v = new T.Vector3(P[i], (P[i + 1] - 0.42) * 0.9 + 0.25, P[i + 2]).normalize();
      N1.push(v.x, v.y, v.z);
    }
    q.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    q.setAttribute('normal', new T.Float32BufferAttribute(N1, 3));
    q.setIndex(I);
    return q;
  };
  const shapes = [
      crown(
        8,
        detailsEnabled
          ? rainforest.rings
          : [
              [0.12, 0.62],
              [0.34, 1],
              [0.6, 0.92],
              [0.84, 0.52],
            ],
      ),
      crown(5, [
        [0.1, 0.8],
        [0.55, 0.95],
      ]),
      crown(4, [[0.15, 1]]),
    ],
    uR = U.uR,
    pos =
      (vegetation ? wet.shape : '') +
      'float fd=1.-smoothstep(uR*.78,uR,length(aP.xyz-uEye));wq.xyz=wq.xyz*vec3(aS.x,aS.y,aS.x)*fd+aP;gn=normalize(gn/vec3(aS.x,aS.y,aS.x));',
    v = 'attribute vec3 aP;attribute vec3 aS;uniform float uR;uniform vec3 uEye;',
    uEye = { value: new T.Vector3() },
    m = L.patch(
      new T.MeshStandardMaterial({ roughness: 0.95 }),
      {
        v: v + 'uniform sampler2D uMid,uN;uniform vec4 uMb;varying vec3 vT;float vO;',
        pos: (vegetation ? 'float oc=position.y;' : '') + pos,
        vm: vegetation
          ? wet.tint
          : 'vec3 im=textureLod(uMid,(aP.xz-uMb.xy)/uMb.zw,0.).rgb;vT=mix(im,vec3(.040,.066,.022),.35)*(.80+aS.z*.75);',
        f: 'varying vec3 vT;',
        col: 'float tn=texture2D(uN,vW.xz/9.+vW.y/11.).r,dc=length(vW-cameraPosition);diffuseColor.rgb=vT*(.55+.95*tn);',
        nor: 'vec3 tg=(texture2D(uN,vW.xz/5.3+vW.y/6.1).gbr-.5)*vec3(1.5,.8,1.5)*(1.-smoothstep(300.,1600.,dc));normal=normalize((viewMatrix*vec4(normalize(normalize(vG)+tg),0.)).xyz);',
      },
      { ...U, uR, uEye },
    ),
    dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  dm.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uR, uEye });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + v)
      .replace(
        '#include <project_vertex>',
        `vec4 wq=vec4(transformed,1.);vec3 gn=vec3(0.,1.,0.);float oc=position.y;${pos}\nvec4 mvPosition=viewMatrix*wq;gl_Position=projectionMatrix*mvPosition;`,
      );
  };
  const hs = (a, c) => {
    let h = Math.imul(a, 374761393) ^ Math.imul(c, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const plant = (I, J) => {
    const P = [],
      A = [];
    for (let i = I * Q; i < I * Q + Q; i++)
      for (let j = J * Q; j < J * Q + Q; j++) {
        const k = kind(i, j);
        if (!k) continue;
        const e = hs(i, j);
        if (k === 2 && e > 0.72) continue;
        const x = g.x0 + (j + 0.5 + (hs(j, i) - 0.5) * 0.9) * g.step,
          z = g.z0 + (i + 0.5 + (hs(i + 9, j + 5) - 0.5) * 0.9) * g.step;
        if (x > castro.x0 + 4 && x < castro.x0 + castro.w - 4 && z > castro.z0 + 4 && z < castro.z0 + castro.h - 4)
          continue;
        if (bare(x, z)) continue;
        const f = hs(i + 77, j + 31),
          h = k === 3 ? 9 + 9 * f : k === 2 ? 5 + 6 * f : 5 + 5 * f;
        P.push(x, height(x, z) - 0.6, z);
        const radius = k === 3 ? 4.6 + 2.4 * e : 2.6 + h * 0.2 + e,
          seed = hs(i + 3, j + 91);
        if (detailsEnabled && k === 3) {
          const [r, y] = rainforest.broadleaf(radius, h, seed);
          A.push(r, y, seed);
        } else A.push(radius, h, seed);
      }
    return P.length ? [new Float32Array(P), new Float32Array(A)] : null;
  };
  const live = new Map(),
    side = Q * g.step;
  const step = p => {
    uEye.value.copy(p);
    let fresh = false;
    const I0 = Math.floor((p.z - g.z0) / side),
      J0 = Math.floor((p.x - g.x0) / side),
      up = Math.max(0, p.y - Math.max(0, height(p.x, p.z))),
      R = up < REACH ? Math.sqrt(REACH ** 2 - up ** 2) : 0,
      n = Math.ceil(R / side),
      want = [];
    for (let i = -n; i <= n; i++)
      for (let j = -n; j <= n; j++) {
        const d = Math.hypot(g.x0 + (J0 + j + 0.5) * side - p.x, g.z0 + (I0 + i + 0.5) * side - p.z);
        if (R && d < R + side * 0.7 && available((I0 + i) * Q, (J0 + j) * Q)) want.push([d, I0 + i, J0 + j]);
      }
    want.sort((a, c) => a[0] - c[0]);
    // A few milliseconds of planting in each picture
    const t0 = performance.now(),
      first = !live.size;
    step.busy = false;
    const keep = new Set();
    for (const [d, i, j] of want) {
      const q = i * 4096 + j;
      keep.add(q);
      let t = live.get(q);
      if (!t) {
        if (!first && performance.now() - t0 > 5) {
          step.busy = true;
          continue;
        }
        const a = plant(i, j);
        t = {};
        if (a) {
          t.G = shapes.map(s => {
            const e = new T.InstancedBufferGeometry();
            e.index = s.index;
            for (const k in s.attributes) e.setAttribute(k, s.attributes[k]);
            return e;
          });
          const A = new T.InstancedBufferAttribute(a[0], 3),
            B = new T.InstancedBufferAttribute(a[1], 3),
            box = new T.Box3().setFromBufferAttribute(A);
          for (const e of t.G) {
            e.setAttribute('aP', A);
            e.setAttribute('aS', B);
            e.instanceCount = a[0].length / 3;
            e.boundingSphere = box.getBoundingSphere(new T.Sphere());
            e.boundingSphere.radius += 18;
          }
          t.o = new T.Mesh(t.G[1], m);
          t.o.customDepthMaterial = dm;
          t.o.castShadow = t.o.receiveShadow = true;
          S.add(t.o);
          fresh = true;
        }
        live.set(q, t);
      }
      if (t.o) {
        const e = Math.hypot(d, up);
        t.o.geometry = t.G[e < (lite ? 260 : 700) ? 0 : e < (lite ? 900 : 2200) ? 1 : 2];
      }
    }
    for (const [q, t] of live)
      if (!keep.has(q)) {
        if (t.o) {
          S.remove(t.o);
          for (const e of t.G) {
            // The shape is shared: only the copies go
            for (const k of ['position', 'normal']) e.deleteAttribute(k);
            e.index = null;
            e.dispose();
          }
        }
        live.delete(q);
      }
    return fresh;
  };
  return step;
}
// --- Houses of the towns and the countryside: one shape, stretched
const WALLS = [
    '#c9c4b4',
    '#d8d5c9',
    '#b59a5b',
    '#8f4a3c',
    '#5d7f8c',
    '#6f8a6a',
    '#9a7b5c',
    '#7a6a59',
    '#a7a49a',
    '#c7a98a',
    '#86a0a8',
    '#5f4c3e',
  ],
  ROOFS = [
    '#8f918f',
    '#a5a7a5',
    '#6c6e70',
    '#8a3f38',
    '#74352f',
    '#4f5356',
    '#56756a',
    '#5b7484',
    '#9c6a55',
    '#b4b2aa',
    '#7e8280',
    '#93493f',
  ];
// apart: takes the houses that are built by hand somewhere else, and says so
export function cottages(S, L, { head, r }, height, apart) {
  const n = head.tiles.reduce((a, t) => a + t[0], 0),
    X = r.diff(n, 2),
    Y = r.diff(n, 2),
    [l, w, a] = [0, 1, 2].map(() => r.raw(n, 2)),
    [h, cr, cg, cb, s] = [0, 1, 2, 3, 4].map(() => r.raw(n, 1));
  // Corners in halves of the house. k: 0 wall, 1 gable, 2 roof. The last number of a point says how high it is: 0 the ground, 1 the eaves, 2 the ridge, 3 the edge of the roof
  const P = [],
    K = [],
    M = [],
    face = (k, n, ...p) => {
      for (const i of p.length > 3 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]) {
        P.push(p[i][0], p[i][1], p[i][2]);
        K.push(k);
        M.push(...n);
      }
    };
  face(0, [0, 0, 1], [-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]);
  face(0, [0, 0, -1], [1, 0, -1], [-1, 0, -1], [-1, 1, -1], [1, 1, -1]);
  face(0, [1, 0, 0], [1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1]);
  face(0, [-1, 0, 0], [-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1]);
  face(1, [1, 0, 0], [1, 1, 1], [1, 1, -1], [1, 2, 0]);
  face(1, [-1, 0, 0], [-1, 1, -1], [-1, 1, 1], [-1, 2, 0]);
  face(2, [0, 1, 1], [-1, 3, 1], [1, 3, 1], [1, 2, 0], [-1, 2, 0]);
  face(2, [0, 1, -1], [1, 3, -1], [-1, 3, -1], [-1, 2, 0], [1, 2, 0]);
  const g0 = {
      position: new T.Float32BufferAttribute(P, 3),
      normal: new T.Float32BufferAttribute(M, 3),
      aF: new T.Float32BufferAttribute(K, 1),
    },
    v = 'attribute float aF;attribute vec4 aP,aS;attribute vec3 aW,aR;varying vec3 vC;',
    // aP: place and angle. aS: half length, half width, wall, rise of the roof
    pos = `float sl=aS.w/aS.y,o1=aF>1.5?.35:0.;vec3 q0=wq.xyz;wq.x=q0.x*(aS.x+o1);wq.z=q0.z*(aS.y+(q0.y>2.5?o1:0.));wq.y=q0.y<.5?-2.5:q0.y<1.5?aS.z:q0.y<2.5?aS.z+aS.w+(aF>1.5?.05:0.):aS.z-o1*sl+.05;
if(aF>1.5)gn=normalize(vec3(0.,1.,gn.z*sl));vec2 su=aF>1.5?vec2(wq.x,length(vec2(wq.y,wq.z))):vec2(abs(gn.x)>.5?-wq.z*gn.x:wq.x*gn.z,wq.y);
float ca=cos(aP.w),sa=sin(aP.w);mat3 ro=mat3(ca,0.,-sa,0.,1.,0.,sa,0.,ca);float hw=abs(gn.x)>.5?aS.y:aS.x;wq.xyz=ro*wq.xyz+aP.xyz;gn=ro*gn;`,
    m = L.surface(
      v,
      pos,
      'vU=su;float ss=fract(aP.x*.137+aP.z*.071);vK=vec2(aF>1.5?8.:(aF>.5?0.:20.)+(ss<.35?3.:ss<.7?5.:4.)+(aF>.5?0.:min(.99,hw/64.)),ss);vColor=vec4(aF>1.5?aR:aW,1.);vNormal=normalize(mat3(viewMatrix)*vG);',
    ),
    dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  dm.onBeforeCompile = q => {
    q.vertexShader = q.vertexShader
      .replace('#include <common>', '#include <common>\n' + v)
      .replace(
        '#include <project_vertex>',
        `vec4 wq=vec4(transformed,1.);vec3 gn=normal;${pos}\nvec4 mvPosition=viewMatrix*wq;gl_Position=projectionMatrix*mvPosition;`,
      )
      .replace('#include <beginnormal_vertex>', '');
  };
  const W = WALLS.map(c => col(c)),
    R = ROOFS.map(c => col(c)),
    all = [];
  let e = 0;
  for (const [k, ox, oy] of head.tiles) {
    const A = new Float32Array(k * 4),
      B = new Float32Array(k * 4),
      C = new Uint8Array(k * 3),
      D = new Uint8Array(k * 3),
      box = new T.Box3(),
      p = new T.Vector3();
    let i = 0;
    for (const end = e + k; e < end; e++) {
      const x = ox + X[e] / 20,
        z = -(oy + Y[e] / 20),
        t = a[e] / 10000,
        L2 = l[e] / 40,
        W2 = w[e] / 40,
        c = Math.cos(t) * L2 * 0.7,
        d = Math.sin(t) * L2 * 0.7,
        big = L2 * W2 > 65,
        u = (s[e] * 0.618) % 1;
      if (apart([x, -z, 0, L2 * 2, W2 * 2, t, h[e] / 20, cr[e], cg[e], cb[e]])) continue;
      p.set(x, Math.min(height(x, z), height(x + c, z - d), height(x - c, z + d)) + 0.3, z);
      box.expandByPoint(p);
      A.set([p.x, p.y, p.z, t], i * 4);
      B.set([L2, W2, h[e] / 20, Math.min(big ? 3.2 : 2.6, W2 * (big ? 0.28 : 0.42 + 0.25 * u))], i * 4);
      const wl = W[s[e] % 12],
        rf = cr[e] ? [cr[e] / 330, cg[e] / 330, cb[e] / 330] : R[(s[e] >> 3) % 12],
        q = 0.78 + 0.3 * u;
      for (let j = 0; j < 3; j++) {
        C[i * 3 + j] = Math.min(255, wl[j] * q * 255);
        D[i * 3 + j] = Math.min(255, rf[j] * (cr[e] ? 1 : q) * 255);
      }
      i++;
    }
    const g = new T.InstancedBufferGeometry();
    for (const j in g0) g.setAttribute(j, g0[j]);
    g.setAttribute('aP', new T.InstancedBufferAttribute(A, 4));
    g.setAttribute('aS', new T.InstancedBufferAttribute(B, 4));
    g.setAttribute('aW', new T.InstancedBufferAttribute(C, 3, true));
    g.setAttribute('aR', new T.InstancedBufferAttribute(D, 3, true));
    // three.js takes the colours from here when a material has them
    g.setAttribute('color', g.attributes.aW);
    g.instanceCount = i;
    g.boundingSphere = box.getBoundingSphere(new T.Sphere());
    g.boundingSphere.radius += 25;
    const o = new T.Mesh(g, m);
    o.customDepthMaterial = dm;
    o.castShadow = o.receiveShadow = true;
    S.add(o);
    all.push(o);
  }
  return (p, far) => {
    for (const o of all)
      o.visible = o.geometry.boundingSphere.center.distanceTo(p) - o.geometry.boundingSphere.radius < far;
  };
}
// --- Roads, laid on the ground
// boxes: the pieces whose streets are painted on their ground
export function roads(S, L, { head, r }, height, boxes) {
  const n = head.tiles.reduce((a, b) => a + b, 0),
    N = r.raw(n, 2),
    K = r.raw(n, 1),
    X = r.diff(head.points, 4),
    Y = r.diff(head.points, 4),
    m = L.patch(
      new T.MeshStandardMaterial({
        roughness: 0.92,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -8,
      }),
      {
        v: 'attribute vec3 aK;varying vec3 vR;',
        vm: 'vR=aK;',
        f: `varying vec3 vR;uniform vec4 uPb[${boxes.length}];`,
        // vR: metres across, half the width, paved
        col: `for(int i=0;i<${boxes.length};i++){vec2 e=min(vW.xz-uPb[i].xy,uPb[i].xy+uPb[i].zw-vW.xz);if(min(e.x,e.y)>9.)discard;}
float dc=length(vW-cameraPosition),n1=texture2D(uN,vW.xz/7.3).r,n2=texture2D(uN,vW.xz/41.).r,fx=fwidth(vR.x),e=vR.y-abs(vR.x);
if(vR.z<.5&&dc<900.&&e<(n1-.35)*1.6)discard;
vec3 rc=vR.z>.5?vec3(.115,.115,.118)*(.8+.45*n2):vec3(.27,.235,.185)*(.62+.5*n1+.3*n2);
if(vR.z<.5)rc*=1.-.22*smoothstep(.5,0.,abs(abs(vR.x)-.85))*(1.-smoothstep(.3,1.,fx));
if(vR.z>.5&&vR.y>3.2)rc=mix(rc,vec3(.62,.60,.52),(1.-smoothstep(.07,.09+fx,min(abs(vR.x),abs(e-.45))))*min(1.,.16/max(fx,.01)));
diffuseColor.rgb=rc;`,
        ao: 'reflectedLight.directSpecular*=.4;reflectedLight.indirectSpecular*=.4;',
      },
      { uPb: { value: boxes.map(b => new T.Vector4(b.x0, b.z0, b.w, b.h)) } },
    ),
    all = [];
  let l = 0,
    p = 0;
  for (const k of head.tiles) {
    let q = 0;
    for (let i = 0; i < k; i++) q += N[l + i];
    const P = new Float32Array(q * 6),
      M = new Int8Array(q * 8),
      A = new Float32Array(q * 6),
      I = [];
    let o = 0;
    for (let i = 0; i < k; i++, l++) {
      const c = N[l],
        w = (K[l] >> 1) / 20;
      for (let j = 0; j < c; j++, o += 2) {
        const a = p + Math.max(0, j - 1),
          b = p + Math.min(c - 1, j + 1),
          x = X[p + j] / 4,
          z = -Y[p + j] / 4,
          dx = X[b] - X[a],
          dz = Y[a] - Y[b],
          s = Math.hypot(dx, dz) || 1;
        for (const [e, f] of [
          [0, -1],
          [1, 1],
        ]) {
          const u = x - (dz / s) * w * f,
            v = z + (dx / s) * w * f,
            h = height(u, v),
            y = h < 0.25 ? 2.4 : h + 0.3;
          P.set([u, y, v], (o + e) * 3);
          const gx = height(u - 8, v) - height(u + 8, v),
            gz = height(u, v - 8) - height(u, v + 8),
            t = 127 / Math.hypot(gx, 16, gz);
          M.set([gx * t, 16 * t, gz * t, 0], (o + e) * 4);
          A.set([f * w, w, K[l] & 1], (o + e) * 3);
        }
        if (j) I.push(o - 2, o - 1, o, o, o - 1, o + 1);
      }
      p += c;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(P, 3));
    g.setAttribute('normal', new T.BufferAttribute(M, 4, true));
    g.setAttribute('aK', new T.BufferAttribute(A, 3));
    g.setIndex(I);
    g.computeBoundingSphere();
    const o1 = new T.Mesh(g, m);
    o1.receiveShadow = true;
    S.add(o1);
    all.push(o1);
  }
  return (c, far) => {
    for (const o of all)
      o.visible = o.geometry.boundingSphere.center.distanceTo(c) - o.geometry.boundingSphere.radius < far;
  };
}
// --- Farms of the sea: rafts of cages for salmon, and floats in lines, from which the mussels hang
export function farms(S, L, { rafts, lines }) {
  const k = new Kit(),
    grey = col('#8d9290'),
    dark = col('#3d4446'),
    net = col('#23292a');
  for (const [i, [x, y, l, w, a, rows]] of rafts.entries()) {
    k.seed = (i * 0.37) % 1;
    k.place(x, 0, -y, a);
    const side = w / rows,
      n = Math.max(1, Math.round(l / side)),
      X = i => -l / 2 + (l * i) / n,
      Z = j => -w / 2 + side * j;
    for (let j = 0; j <= rows; j++) {
      const q = rows > 1 && j === 1 ? 1.5 : 0.9;
      k.box(-l / 2 - 1, l / 2 + 1, 0.15, 0.75, Z(j) - q, Z(j) + q, grey, 0);
      for (const o of [-q, q]) k.box(-l / 2, l / 2, 1.75, 1.83, Z(j) + o - 0.04, Z(j) + o + 0.04, dark, 0);
    }
    for (let i = 0; i <= n; i++) {
      k.box(X(i) - 0.8, X(i) + 0.8, 0.15, 0.7, -w / 2, w / 2, grey, 0);
      for (let j = 0; j <= rows; j++) k.box(X(i) - 0.12, X(i) + 0.12, 0.7, 4.2, Z(j) - 0.12, Z(j) + 0.12, net, 0);
    }
  }
  const m = k.mesh(L.built);
  S.add(m);
  // Floats: a few faces each
  const g = new T.OctahedronGeometry(1, 0),
    M = new T.Matrix4(),
    list = [],
    r = random(12);
  for (const [x, y, l, a] of lines) {
    const n = Math.round(l / 4.5);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) * 4.5 - l / 2,
        s = 0.75 + 0.3 * r();
      list.push(
        M.clone()
          .makeRotationY(a + r() * 0.3)
          .scale(new T.Vector3(1.25 * s, 0.8 * s, 0.9 * s))
          .setPosition(x + Math.cos(a) * t, 0.2, -y - Math.sin(a) * t),
      );
    }
  }
  const o = new T.InstancedMesh(g, L.patch(new T.MeshStandardMaterial({ roughness: 0.6 })), list.length),
    c = [col('#2a2d2e'), col('#2a2d2e'), col('#c9622a'), col('#d8d4c6')],
    C = new T.Color();
  list.forEach((q, i) => {
    o.setMatrixAt(i, q);
    o.setColorAt(i, C.setRGB(...c[Math.floor(r() * 4)]));
  });
  o.computeBoundingSphere();
  S.add(o);
}
