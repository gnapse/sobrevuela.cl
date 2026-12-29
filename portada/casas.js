// Houses: one shape, a box with a gable roof, stretched for each of them. Only good from some hundred metres
const WALLS = [
    '#d9d4c6',
    '#cfc6b0',
    '#b9b2a2',
    '#8c6a4c',
    '#6d5a48',
    '#a58460',
    '#c8b48c',
    '#9aa59b',
    '#7f8d92',
    '#e2ded4',
    '#75503c',
    '#b7a793',
  ],
  ROOFS = [
    '#5c5f62',
    '#74777a',
    '#8b8d8e',
    '#6e3b34',
    '#7d4a3e',
    '#4a4e52',
    '#50635a',
    '#5a6a74',
    '#8a6a58',
    '#9a9a96',
    '#3f4245',
    '#6a5148',
  ];
export function createTowns({ S, T, patch, height, lite, inside }, { head, r }, onHouse) {
  const n = head.tiles.reduce((a, t) => a + t[0], 0),
    [X, Y, L, W] = [0, 1, 2, 3].map(() => r.raw(n, 2)),
    [A, H, C] = [0, 1, 2].map(() => r.raw(n, 1));
  // k: 0 wall, 1 roof
  const P = [],
    N = [],
    K = [],
    I = [],
    face = (k, nn, ...p) => {
      const o = P.length / 3;
      for (const q of p) {
        P.push(...q);
        N.push(...nn);
        K.push(k);
      }
      I.push(o, o + 1, o + 2);
      if (p.length > 3) I.push(o, o + 2, o + 3);
    },
    a = 0.5,
    e = 0.54;
  face(0, [0, 0, 1], [-a, -1, a], [a, -1, a], [a, 1, a], [-a, 1, a]);
  face(0, [0, 0, -1], [a, -1, -a], [-a, -1, -a], [-a, 1, -a], [a, 1, -a]);
  face(0, [1, 0, 0], [a, -1, a], [a, -1, -a], [a, 1, -a], [a, 1, a]);
  face(0, [-1, 0, 0], [-a, -1, -a], [-a, -1, a], [-a, 1, a], [-a, 1, -a]);
  face(0, [1, 0, 0], [a, 1, a], [a, 1, -a], [a, 2, 0]);
  face(0, [-1, 0, 0], [-a, 1, -a], [-a, 1, a], [-a, 2, 0]);
  face(1, [0, 0.8, 0.6], [-e, 0.95, e], [e, 0.95, e], [e, 2, 0], [-e, 2, 0]);
  face(1, [0, 0.8, -0.6], [e, 0.95, -e], [-e, 0.95, -e], [-e, 2, 0], [e, 2, 0]);
  const m = patch(new T.MeshLambertMaterial(), {
      v: 'attribute vec4 aP;attribute vec4 aS;attribute float k;varying vec3 vC;varying vec2 vF;varying float vK;attribute vec3 cw;attribute vec3 cr;',
      // aP: place and turn. aS: length, width, height of the walls and of the roof
      pos: 'float ca=cos(aP.w),sa=sin(aP.w);vec3 lp=wq.xyz*vec3(aS.x,1.,aS.y);lp.y=wq.y<0.?-2.5:wq.y<=1.?wq.y*aS.z:aS.z+(wq.y-1.)*aS.w;vF=vec2(abs(gn.x)>.5?lp.z:lp.x,lp.y);wq.xyz=vec3(lp.x*ca-lp.z*sa,lp.y,lp.x*sa+lp.z*ca)+aP.xyz;gn=normalize(gn/vec3(1.,max(aS.w/aS.y,.02)*1.5,1.));gn=vec3(gn.x*ca-gn.z*sa,gn.y,gn.x*sa+gn.z*ca);vC=k>.5?cr:cw;vK=k;',
      f: 'varying vec3 vC;varying vec2 vF;varying float vK;',
      col: 'float dc=length(vW-cameraPosition),fd=1.-smoothstep(500.,2600.,dc);vec3 cc=vC;if(vK<.5){vec2 q=vec2(vF.x/2.3,vF.y/2.7),fr=fract(q);float w=step(.28,fr.x)*step(fr.x,.72)*step(.34,fr.y)*step(fr.y,.80);cc=mix(cc,vec3(.05,.06,.07),w*.8*fd+.13*(1.-fd));}else cc*=1.-.18*fd*step(.82,fract(vF.x/.9));diffuseColor.rgb=cc*(.85+.3*texture2D(uN,vW.xz/19.).r);',
      nor: 'normal=normalize((viewMatrix*vec4(vG,0.)).xyz);',
    }),
    col = s => new T.Color(s);
  const w = WALLS.map(col),
    o = ROOFS.map(col),
    all = [];
  let q = 0;
  for (const [k, x0, z0] of head.tiles) {
    const aP = new Float32Array(k * 4),
      aS = new Float32Array(k * 4),
      cw = new Float32Array(k * 3),
      cr = new Float32Array(k * 3),
      box = new T.Box3(),
      v = new T.Vector3();
    for (let i = 0; i < k; i++, q++) {
      const x = x0 + X[q] / 20,
        z = z0 + Y[q] / 20,
        l = L[q] / 20,
        b = W[q] / 20,
        y = height(x, z),
        // Inside the two squares seen from close by there are better ones, see entorno.js
        out = inside('iglesia', x, z, 4) || inside('teatro', x, z, 4) ? 0.001 : 1;
      aP.set([x, y, z, (A[q] / 255) * Math.PI], i * 4);
      aS.set(
        [l, b, H[q] / 5, b > 16 ? 0.6 : b * (0.28 + (C[q] % 5) * 0.05)].map(v => v * out),
        i * 4,
      );
      if (onHouse && out === 1) onHouse(x, y, z, aP[i * 4 + 3], l, b, H[q] / 5, aS[i * 4 + 3]);
      w[C[q] % 12].toArray(cw, i * 3);
      o[(C[q] >> 4) % 12].toArray(cr, i * 3);
      box.expandByPoint(v.set(x, y, z));
    }
    const g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('k', new T.Float32BufferAttribute(K, 1));
    g.setIndex(I);
    for (const [n, a, s] of [
      ['aP', aP, 4],
      ['aS', aS, 4],
      ['cw', cw, 3],
      ['cr', cr, 3],
    ])
      g.setAttribute(n, new T.InstancedBufferAttribute(a, s));
    g.instanceCount = k;
    g.boundingSphere = box.getBoundingSphere(new T.Sphere());
    g.boundingSphere.radius += 40;
    const h = new T.Mesh(g, m);
    h.receiveShadow = true;
    S.add(h);
    all.push(h);
  }
  // Smaller than a dot on the screen: not drawn
  return (p, px) => {
    for (const h of all) {
      const s = h.geometry.boundingSphere;
      h.visible = 9 / (Math.max(1, s.center.distanceTo(p) - s.radius) * px) > (lite ? 1.4 : 0.8);
    }
    return false;
  };
}
