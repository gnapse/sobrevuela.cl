// The forest. One tree for each wooded cell of 10 m, in squares of 320 m that are planted when the camera comes near: from chiloe/land.js.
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
    [0, 0.6, 0, 0.44, 0.86],
    [0.2, 0.42, 0.16, 0.34, 0.9],
    [-0.2, 0.4, -0.12, 0.34, 0.9],
  ];
export function createWoods({ S, T, patch, height, lite, inside, U, G }, { head: g, r }, ex) {
  const b = r.raw((g.rows * g.cols) / 4, 1),
    w = g.cols / 4,
    Q = 16,
    REACH = lite ? 1150 : 1900;
  for (let i = w; i < b.length; i++) b[i] ^= b[i - w];
  const kind = (i, j) =>
    i < 0 || j < 0 || i >= g.rows || j >= g.cols ? 0 : (b[i * w + (j >> 2)] >> ((j & 3) * 2)) & 3;
  const shapes = [
      crown(T, PINE, 0, true),
      crown(T, ROUND, 0, false),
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
    uR = { value: REACH },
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
        vm: 'vec3 im=textureLod(uMid,(aP.xz-uMb.xy)/uMb.zw,1.).rgb;im.b=min(im.b,im.g*.5);float gv=texture2D(uN,aP.xz/210.).r*.6+texture2D(uN,aP.zx/67.).r*.4;vT=mix(im*1.25,mix(vec3(.040,.062,.018),vec3(.098,.112,.032),fract(aS.z*7.3)),.6)*(.62+aS.z*.75)*mix(vec3(.72,.86,.95),vec3(1.32,1.16,.80),smoothstep(.34,.64,gv));vO=oc;',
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
  const group = (P, A) => {
    const a = new T.InstancedBufferAttribute(P, 3),
      c = new T.InstancedBufferAttribute(A, 3),
      box = new T.Box3().setFromBufferAttribute(a),
      t = {
        G: shapes.map(s => {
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
        const cx = g.x0 + j * g.step,
          cz = g.z0 + i * g.step;
        if (Math.abs(cx + 13520) < 205 && Math.abs(cz + 35) < 195) {
          // Shrubs rooted in the ledges behind the two stacks.
          const n = 2;
          for (let a = 0; a < n; a++)
            for (let b = 0; b < n; b++) {
              const x = cx + ((a + hs(i + a, j + b)) / n) * 10,
                z = cz + ((b + hs(j - a, i - b)) / n) * 10;
              const y = height(x, z),
                v = hs(i * 11 + a, j * 7 + b);
              if (y < 211 || (y < 218 && v < 0.83) || v < 0.15) continue;
              const h = 2 + 7 * v;
              P.push(x, y - 1.35, z);
              A.push(h * 0.54, h, v);
            }
          continue;
        }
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
  const step = (p, fov) => {
    uEye.value.copy(p);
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
    want.sort((a, c) => a[0] - c[0]);
    // A few milliseconds of planting in each picture
    const t0 = performance.now(),
      first = !live.size,
      keep = new Set();
    step.busy = false;
    for (const [d, i, j] of want) {
      const q = i * 4096 + j;
      keep.add(q);
      let t = live.get(q);
      if (!t) {
        if (!first && performance.now() - t0 > 5) {
          step.busy = true;
          continue;
        }
        live.set(q, (t = plant(i, j)));
        fresh ||= !!t.o;
      }
      if (t.o) {
        const e = (Math.hypot(d, up) * fov) / 30;
        t.o.geometry = t.G[e < (lite ? 200 : 380) ? 0 : e < (lite ? 600 : 800) ? 1 : 2];
      }
    }
    for (const [q, t] of live)
      if (!keep.has(q)) {
        if (t.o) {
          S.remove(t.o);
          for (const e of t.G) {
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
