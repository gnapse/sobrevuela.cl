// Places drawn one by one: the church, the airport, the hospital, the hotels, the market, Orongo, the harbours and the cemetery.
// Outlines come from the map (town.py). Shapes and colours were made by eye from photos
import * as T from 'three';
// How the shader fills a face: see KIND in townMaterial
const PLAIN = 0,
  SHEET = 1,
  MORTAR = 2,
  DRY = 3,
  GRASS = 4,
  THATCH = 5,
  GLASS = 6,
  SLATE = 7;
export const townMaterial = {
  v: 'attribute float aP;attribute vec3 aC;varying float vP;varying vec3 vC,vG;',
  vm: 'vP=aP;vC=aC;vG=normal;',
  f: `varying float vP;varying vec3 vC,vG;float h1(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
// Cells of irregular stones: distance to the joint, and a number for each stone
vec2 stones(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,k=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=vec2(h1(i+g),h1(i+g+37.))*.8+.1;float d=length(g+o-f);if(d<a){b=a;a=d;k=h1(i+g+11.);}else b=min(b,d);}return vec2(b-a,k);}`,
  col: `vec3 gn=normalize(vG);vec2 tg=normalize(vec2(-gn.z,gn.x)+1e-5),uv=abs(gn.y)>.75?vW.xz:vec2(dot(vW.xz,tg),vW.y);float dv=length(vW-cameraPosition),nr=1.-smoothstep(120.,520.,dv),q1=texture2D(uN,uv/7.3).r,q2=texture2D(uN,uv/1.9).r;vec3 cc=vC;
if(vP<.5)cc*=.88+.24*q1;
else if(vP<1.5){vec2 dn=normalize(gn.xz+1e-5);float u=dot(vW.xz,vec2(-dn.y,dn.x));cc*=(.82+.34*q1)*(1.+nr*.13*sin(u*20.));cc=mix(cc,vec3(.19,.10,.065),smoothstep(.60,.80,q1*.7+q2*.4)*.45);}
else if(vP<2.5){vec2 s=stones(uv/.62);cc=mix(vec3(.62,.60,.56),vec3(.075,.066,.060)*(.6+.9*s.y),mix(.72,smoothstep(.05,.16,s.x),nr));}
else if(vP<3.5){vec2 s=stones(uv/vec2(.55,.42));cc*=mix(.75,(.30+.95*s.y)*smoothstep(.0,.22,s.x)+.12,nr);}
else if(vP<4.5){float g=texture2D(uN,vW.xz/3.1).r,k=texture2D(uN,vW.xz/19.).r;cc=mix(cc,cc*vec3(1.22,1.02,.95),smoothstep(.42,.66,k))*(.45+1.1*g);}
else if(vP<5.5){vec2 dn=normalize(gn.xz+1e-5);float u=dot(vW.xz,vec2(-dn.y,dn.x));cc*=.55+.55*texture2D(uN,vec2(u/1.3,vW.y/9.)).r+.35*q1;cc*=1.-.25*nr*step(.86,fract(vW.y/.62));}
else if(vP<6.5){vec2 gr=abs(fract(uv/vec2(1.5,1.5))-.5);cc=mix(cc,vec3(.42,.42,.41),nr*step(.462,max(gr.x,gr.y)));}
else{float r=floor(uv.y/.13),j=h1(vec2(floor(uv.x/.7+h1(vec2(r,3.))*9.),r));cc*=mix(.85,(.45+1.15*j)*(.55+.45*smoothstep(.0,.25,abs(fract(uv.y/.13)-.5)*2.-.05)),nr);}
diffuseColor.rgb=cc;`,
  em: 'if(vP>5.5&&vP<6.5){vec3 rv=reflect(normalize(vW-cameraPosition),normalize(vG));rv.y=abs(rv.y);outgoingLight+=grade(skyc(rv),.4)*.16;}',
};
const WHITE = [0.72, 0.71, 0.68],
  STONE = [0.1, 0.088, 0.078],
  TURF = [0.074, 0.088, 0.036],
  DARK = [0.035, 0.045, 0.055],
  RUST = [0.36, 0.06, 0.035],
  WOOD = [0.33, 0.17, 0.075];
// Collects faces. A frame puts them in the world: origin, and the direction of its x axis in degrees (0 = east, 90 = north)
const builder = () => {
  const P = [],
    C = [],
    K = [];
  let ox = 0,
    oy = 0,
    oz = 0,
    cs = 1,
    sn = 0;
  const b = {
    at(x, y, z, deg = 0) {
      ox = x;
      oy = y;
      oz = z;
      cs = Math.cos((deg * Math.PI) / 180);
      sn = Math.sin((deg * Math.PI) / 180);
      return b;
    },
    // Local: x along, y up, z towards the viewer when x points right
    put([x, y, z]) {
      P.push(ox + x * cs + z * sn, oy + y, oz - x * sn + z * cs);
    },
    tri(c, k, ...p) {
      for (const q of p) {
        b.put(q);
        C.push(...c);
        K.push(k);
      }
    },
    quad: (c, k, p, q, r, s) => (b.tri(c, k, p, q, r), b.tri(c, k, p, r, s)),
    box(c, k, x0, x1, y0, y1, z0, z1, top = [c, k]) {
      const v = (x, y, z) => [x, y, z];
      b.quad(c, k, v(x0, y0, z1), v(x1, y0, z1), v(x1, y1, z1), v(x0, y1, z1));
      b.quad(c, k, v(x1, y0, z0), v(x0, y0, z0), v(x0, y1, z0), v(x1, y1, z0));
      b.quad(c, k, v(x1, y0, z1), v(x1, y0, z0), v(x1, y1, z0), v(x1, y1, z1));
      b.quad(c, k, v(x0, y0, z0), v(x0, y0, z1), v(x0, y1, z1), v(x0, y1, z0));
      b.quad(...top, v(x0, y1, z1), v(x1, y1, z1), v(x1, y1, z0), v(x0, y1, z0));
      b.quad(c, k, v(x0, y0, z0), v(x1, y0, z0), v(x1, y0, z1), v(x0, y0, z1));
    },
    // A beam between two points, w thick
    beam(c, k, p, q, w) {
      const d = new T.Vector3(...q).sub(new T.Vector3(...p)).normalize(),
        u = Math.abs(d.y) > 0.9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0),
        s = new T.Vector3()
          .crossVectors(d, u)
          .normalize()
          .multiplyScalar(w / 2),
        t = new T.Vector3()
          .crossVectors(s, d)
          .normalize()
          .multiplyScalar(w / 2),
        e = (a, i, j) => [a[0] + s.x * i + t.x * j, a[1] + s.y * i + t.y * j, a[2] + s.z * i + t.z * j],
        R = [
          [1, 1],
          [1, -1],
          [-1, -1],
          [-1, 1],
        ];
      R.forEach(([i, j], n) => {
        const [i2, j2] = R[(n + 1) % 4];
        b.quad(c, k, e(p, i, j), e(q, i, j), e(q, i2, j2), e(p, i2, j2));
      });
      b.quad(c, k, ...R.map(r => e(q, ...r)));
      b.quad(c, k, ...R.map(r => e(p, ...r)).reverse());
    },
    // Turned shape: [radius, height] from the bottom up
    lathe(c, k, pr, n, x = 0, z = 0, turn = 0) {
      const at = (r, y, i) => {
        const a = ((i + turn) / n) * 2 * Math.PI;
        return [x + Math.cos(a) * r, y, z - Math.sin(a) * r];
      };
      for (let j = 1; j < pr.length; j++)
        for (let i = 0; i < n; i++) {
          const [r0, y0] = pr[j - 1],
            [r1, y1] = pr[j];
          b.quad(c, k, at(r0, y0, i), at(r0, y0, i + 1), at(r1, y1, i + 1), at(r1, y1, i));
        }
    },
    // Walls of an outline (list of [x, z] in the world), from y0 to y1. Faces outwards for outlines that run counterclockwise on the map
    walls(c, k, L, y0, y1) {
      b.at(0, 0, 0);
      L.forEach((p, i) => {
        const q = L[(i + 1) % L.length];
        b.quad(c, k, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]);
      });
    },
    done() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setAttribute('aC', new T.Float32BufferAttribute(C, 3));
      g.setAttribute('aP', new T.Float32BufferAttribute(K, 1));
      g.computeVertexNormals();
      return g;
    },
  };
  return b;
};
const rng = s => () => {
  s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
  return s / 4294967296;
};
const deg = (dx, dz) => (Math.atan2(-dz, dx) * 180) / Math.PI;

// Roofs over free outlines, with a wall of plaster, glass or stone under them
const domes = (b, list, ground) => {
  const look = {
    eco: { roof: [TURF, GRASS], wall: [[0.24, 0.155, 0.12], PLAIN], edge: [0.2, 0.17, 0.15] },
    explora: { roof: [[0.3, 0.27, 0.22], PLAIN], wall: [[0.3, 0.16, 0.08], PLAIN], edge: [0.42, 0.36, 0.28] },
    market: { roof: [[0.3, 0.24, 0.16], THATCH], wall: [STONE, DRY], edge: [0.2, 0.15, 0.1] },
    hospital: { roof: [[0.46, 0.45, 0.43], PLAIN], wall: [[0.4, 0.27, 0.2], PLAIN], edge: [0.5, 0.42, 0.36] },
    airport: { roof: [[0.1, 0.21, 0.13], SHEET], wall: [[0.55, 0.27, 0.06], PLAIN], edge: [0.13, 0.09, 0.06] },
  };
  for (const { k, rings, p, t } of list) {
    const n = rings.at(-1);
    const l = look[k];
    let y = -99,
      low = 99;
    for (let i = 0; i < n; i++) {
      const g = ground(p[i * 3], p[i * 3 + 2]);
      y = Math.max(y, g);
      low = Math.min(low, g);
    }
    y = low + (y - low) * 0.6;
    const q = i => [p[i * 3], p[i * 3 + 1] + y, p[i * 3 + 2]],
      eave = p[1] + y;
    b.at(0, 0, 0);
    for (let i = 0; i < t.length; i += 3) b.tri(...l.roof, q(t[i]), q(t[i + 1]), q(t[i + 2]));
    // The outline, then the courtyards
    rings.forEach((e, j) => {
      const from = j ? rings[j - 1] : 0,
        n = e - from,
        L = Array.from({ length: n }, (_, i) => [p[(from + i) * 3], p[(from + i) * 3 + 2]]);
      b.walls(l.edge, PLAIN, L, eave - (k == 'market' ? 0.25 : 0.55), eave);
      // The wall stands back under the edge of the roof
      const W = L.map((c, i) => {
        const a = L[(i + n - 1) % n],
          d = L[(i + 1) % n],
          dx = d[0] - a[0],
          dz = d[1] - a[1],
          m = Math.hypot(dx, dz) || 1,
          s = k == 'market' || k == 'airport' ? 0.9 : 0.6;
        return [c[0] + (dz / m) * s, c[1] - (dx / m) * s];
      });
      const top = eave - 0.2,
        glass = { eco: [0.5, 2.5], explora: [0.4, 2.7], airport: [0.9, 2.8], hospital: [1.2, 2.3] }[k];
      b.walls(...(k == 'hospital' ? [STONE, DRY] : l.wall), W, low - 1, y + (glass ? glass[0] : 1.4));
      if (glass) {
        b.walls(...l.wall, W, y + glass[1], top);
        // Windows and wall take turns
        let s = 0;
        W.forEach((c, i) => {
          const d = W[(i + 1) % n],
            m = Math.hypot(d[0] - c[0], d[1] - c[1]),
            N = Math.max(1, Math.round(m / 2));
          for (let j = 0; j < N; j++) {
            const e = u => [c[0] + (d[0] - c[0]) * u, c[1] + (d[1] - c[1]) * u],
              [f, g] = [e(j / N), e((j + 1) / N)],
              w = s++ % 3 != 0;
            b.at(0, 0, 0);
            b.quad(
              ...(w ? [DARK, GLASS] : l.wall),
              [f[0], y + glass[0], f[1]],
              [g[0], y + glass[0], g[1]],
              [g[0], y + glass[1], g[1]],
              [f[0], y + glass[1], f[1]],
            );
          }
        });
      } else {
        // The market is open under the thatch, on posts
        W.forEach(c => {
          b.at(c[0], 0, c[1]);
          b.box(WOOD, PLAIN, -0.12, 0.12, y + 1.3, top + 0.3, -0.12, 0.12);
        });
      }
    });
  }
};

// Iglesia de la Santa Cruz. Its front looks west, down Te Pito o Te Henua, to the sea
const church = (b, o, ground) => {
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
    f = mid(o[1], o[3] ?? o[2]),
    e = mid(o[0], o[4] ?? o[3]),
    D = Math.hypot(e[0] - f[0], e[1] - f[1]),
    y = Math.max(ground(...f), ground(...e)) + 0.5;
  // Frame: x along the front to the right of someone who looks at it, z out of the front
  b.at(f[0], y, f[1], deg(e[0] - f[0], e[1] - f[1]) - 90);
  const w = 7.2,
    fl = 0.9,
    eave = 4.6,
    top = 7.2,
    roof = (x, h = 0) => top + h - ((top - eave) * Math.abs(x)) / w,
    clay = [0.25, 0.095, 0.06],
    paint = [0.42, 0.035, 0.03];
  // Nave: stone base, white walls, windows
  b.box(WHITE, PLAIN, -w, w, -2.5, eave, -D, -4.2);
  for (const s of [-1, 1])
    for (let z = -D + 3; z < -7; z += 4.4) {
      b.box(DARK, GLASS, s * w - 0.06, s * w + 0.06, 2.3, 3.8, z - 1.3, z + 1.3);
      b.box(WHITE, PLAIN, s * w - 0.1, s * w + 0.1, 2.1, 2.3, z - 1.5, z + 1.5);
    }
  b.tri(WHITE, PLAIN, [w, eave, -D], [-w, eave, -D], [0, top, -D]);
  // Roof: two slopes with white edges
  for (const s of [-1, 1]) {
    const x = s * (w + 0.8),
      p = [
        [0, top + 0.12, 0.8],
        [x, roof(x, 0.12), 0.8],
        [x, roof(x, 0.12), -D - 0.6],
        [0, top + 0.12, -D - 0.6],
      ];
    b.quad(clay, SHEET, ...(s > 0 ? [p[1], p[2], p[3], p[0]] : [p[0], p[3], p[2], p[1]]));
    b.beam(WHITE, PLAIN, [0, top - 0.1, 0.8], [x, roof(x, -0.1), 0.8], 0.55);
    b.beam(WHITE, PLAIN, [x, roof(x, -0.05), 0.8], [x, roof(x, -0.05), -D - 0.6], 0.3);
    b.quad(
      ...[WHITE, PLAIN],
      ...(s > 0 ? [p[0], p[3], p[2], p[1]] : [p[1], p[2], p[3], p[0]]).map(q => [q[0], q[1] - 0.2, q[2]]),
    );
  }
  // Porch: floor, wall of dark stones in white mortar, four white pillars with painted figures, three flat arches
  b.box([0.36, 0.33, 0.3], PLAIN, -w, w, -2.5, fl, -4.2, 0.4);
  b.box(WHITE, MORTAR, -w, w, fl, eave, -4.3, -4.1);
  b.tri(WHITE, MORTAR, [-w, eave, -4.1], [w, eave, -4.1], [0, top, -4.1]);
  for (const s of [-1, 1]) {
    b.box(WHITE, MORTAR, s * 6 - 1.2, s * 6 + 1.2, fl, roof(6) - 0.4, -4.1, -0.6);
    b.box(DARK, GLASS, s * 3.4 - 0.7, s * 3.4 + 0.7, 2, 4.2, -4.12, -4);
    b.beam(paint, PLAIN, [s * 3.4 - 0.9, 1.9, -3.96], [s * 3.4 - 0.9, 4.4, -3.96], 0.16);
    b.beam(paint, PLAIN, [s * 3.4 + 0.9, 1.9, -3.96], [s * 3.4 + 0.9, 4.4, -3.96], 0.16);
  }
  b.box([0.1, 0.05, 0.035], PLAIN, -1.05, 1.05, fl, 3.5, -4.1, -3.95);
  b.box(WHITE, PLAIN, -1.4, 1.4, 3.5, 4.1, -4.1, -3.85);
  const posts = [-5.6, -1.9, 1.9, 5.6];
  for (const x of posts) {
    b.box(WHITE, PLAIN, x - 0.3, x + 0.3, fl, roof(x) - 0.2, -0.3, 0.3);
    for (let v = 1.3, i = 0; v < 4; v += 0.55, i++)
      b.box(paint, PLAIN, x - (i % 2 ? 0.2 : 0.1), x + (i % 2 ? 0.08 : 0.2), v, v + 0.38, 0.3, 0.33);
  }
  for (let i = 0; i < 3; i++) {
    const [x0, x1] = [posts[i] + 0.3, posts[i + 1] - 0.3],
      h = x => 3.75 + 0.55 * (1 - ((2 * (x - x0)) / (x1 - x0) - 1) ** 2);
    for (let j = 0; j < 8; j++) {
      const a = x0 + ((x1 - x0) * j) / 8,
        c = x0 + ((x1 - x0) * (j + 1)) / 8;
      b.quad(WHITE, PLAIN, [a, h(a), 0.2], [c, h(c), 0.2], [c, 4.75, 0.2], [a, 4.75, 0.2]);
      b.quad(WHITE, PLAIN, [c, h(c), -0.2], [a, h(a), -0.2], [a, 4.75, -0.2], [c, 4.75, -0.2]);
      b.quad(WHITE, PLAIN, [a, h(a), -0.2], [c, h(c), -0.2], [c, h(c), 0.2], [a, h(a), 0.2]);
      if (j % 2)
        b.quad(
          paint,
          PLAIN,
          [a, h(a) + 0.12, 0.23],
          [c, h(c) + 0.1, 0.23],
          [c, h(c) + 0.32, 0.23],
          [a, h(a) + 0.34, 0.23],
        );
    }
  }
  // Steps, wider at the bottom, with rails
  for (let i = 0; i < 8; i++) {
    const h = fl - 0.17 * (i + 1);
    b.box([0.2, 0.185, 0.17], PLAIN, -6 - i * 0.12, 6 + i * 0.12, -2.5, h, 0.4 + i * 0.38, 0.4 + (i + 1) * 0.38);
  }
  for (const s of [-1, 1]) {
    b.beam(WHITE, PLAIN, [s * 6.2, fl + 0.9, 0.4], [s * 7, 0.5, 3.6], 0.07);
    for (const [z, h] of [
      [0.5, fl + 0.9],
      [2, fl + 0.15],
      [3.5, 0.55],
    ])
      b.beam(WHITE, PLAIN, [s * (6.2 + z * 0.22), h - 1, z], [s * (6.2 + z * 0.22), h, z], 0.07);
  }
  // The open frame on the roof: a small gable with the statue of Christ and a cross, and a lower bay with the bell
  const z = 0.1;
  for (const [x, h] of [
    [-5, 8],
    [-2.1, 8.9],
    [2.1, 8.9],
  ])
    b.box(WHITE, PLAIN, x - 0.22, x + 0.22, roof(x) - 0.2, h, z - 0.22, z + 0.22);
  b.box(WHITE, PLAIN, -5.3, -2.1, 7.8, 8.2, z - 0.25, z + 0.25);
  for (const s of [-1, 1]) b.beam(WHITE, PLAIN, [s * 2.6, 8.7, z], [0, 9.8, z], 0.42);
  b.lathe(
    [0.35, 0.22, 0.06],
    PLAIN,
    [
      [0.32, 7.1],
      [0.26, 7.3],
      [0.16, 7.6],
      [0.02, 7.7],
    ],
    10,
    -3.6,
    z,
  );
  b.lathe(
    WHITE,
    PLAIN,
    [
      [0.3, 7.2],
      [0.26, 8.2],
      [0.12, 8.5],
      [0.15, 8.75],
      [0, 8.95],
    ],
    8,
    0,
    z,
  );
  b.beam(WHITE, PLAIN, [-0.8, 8.3, z + 0.1], [0.8, 8.3, z + 0.1], 0.14);
  b.beam([0.3, 0.3, 0.3], PLAIN, [0, 9.7, z], [0, 11.9, z], 0.11);
  b.beam([0.3, 0.3, 0.3], PLAIN, [-0.6, 11.2, z], [0.6, 11.2, z], 0.11);
};

// Terminal: two walkways towards the planes, each under a pointed wooden arch. Control tower. A Boeing 787 on the apron
const airport = (b, tower, ground) => {
  const out = deg(35.6, 18.2);
  for (const [x, z] of [
    [-8420.3, 4008.3],
    [-8424.2, 4021.6],
  ]) {
    b.at(x, ground(x, z), z, out - 90 + 180);
    const n = 12,
      p = i => {
        const t = i / n;
        return [t * 3.4, 5.4 * Math.sqrt(Math.max(0, 1 - (1 - (1 - t)) ** 1.8))];
      };
    for (const s of [-1, 1])
      for (let i = 0; i < n; i++) {
        const [x0, y0] = p(i),
          [x1, y1] = p(i + 1);
        for (const d of [1.6, -5]) b.beam([0.5, 0.29, 0.08], PLAIN, [s * x0, y0, d], [s * x1, y1, d], 0.42);
        const q = [
          [s * x0, y0 + 0.1, 1.7],
          [s * x1, y1 + 0.1, 1.7],
          [s * x1, y1 + 0.1, -6],
          [s * x0, y0 + 0.1, -6],
        ];
        b.quad([0.1, 0.21, 0.13], SHEET, ...(s > 0 ? q : q.reverse()));
        b.quad([0.3, 0.2, 0.1], PLAIN, ...q.map(v => [v[0], v[1] - 0.14, v[2]]).reverse());
      }
  }
  if (tower) {
    const c = [(tower[0][0] + tower[2][0]) / 2, (tower[0][1] + tower[2][1]) / 2],
      g = [0.42, 0.42, 0.38];
    b.at(c[0], ground(...c), c[1], deg(tower[1][0] - tower[0][0], tower[1][1] - tower[0][1]));
    b.box(g, PLAIN, -4.2, 4.2, -1, 17, -4.2, 4.2);
    b.box(g, PLAIN, -4.7, 4.7, 15.4, 17.4, -4.7, 4.7);
    for (const s of [-1, 1]) {
      b.box([0.05, 0.08, 0.11], GLASS, -3.3, 3.3, 1, 14.8, s * 4.25 - 0.08, s * 4.25 + 0.08);
      b.box([0.05, 0.08, 0.11], GLASS, s * 4.25 - 0.08, s * 4.25 + 0.08, 1, 14.8, -1.6, 1.6);
    }
    b.lathe(
      [0.25, 0.26, 0.25],
      PLAIN,
      [
        [3.3, 17.4],
        [3.3, 18.5],
        [3.9, 18.6],
        [3.9, 18.8],
      ],
      8,
      0,
      0,
      0.5,
    );
    b.lathe(
      [0.05, 0.08, 0.1],
      GLASS,
      [
        [3.1, 18.8],
        [3.9, 21],
      ],
      8,
      0,
      0,
      0.5,
    );
    b.lathe(
      [0.3, 0.31, 0.3],
      PLAIN,
      [
        [4.2, 21],
        [4.2, 21.5],
        [0, 21.7],
      ],
      8,
      0,
      0,
      0.5,
    );
    for (const [x, z, h] of [
      [1.5, 1, 26],
      [-1.8, -1, 25],
      [0, 2, 24],
    ])
      b.beam([0.3, 0.3, 0.3], PLAIN, [x, 21.5, z], [x, h, z], 0.12);
  }
  // The plane: 63 m long, wings of 60 m. x to the nose
  const x = -8352,
    z = 4118,
    Y = ground(x, z) + 5.2,
    skin = [0.74, 0.74, 0.75],
    blue = [0.018, 0.02, 0.16],
    grey = [0.42, 0.43, 0.45];
  b.at(x, Y, z, deg(-35.6, -18.2) + 90);
  const R = [
      [-31, 0.15, 1.6],
      [-27, 0.9, 1.25],
      [-20, 2, 0.75],
      [-12, 2.85, 0.1],
      [20, 2.9, 0],
      [25, 2.65, -0.1],
      [28.5, 1.8, -0.4],
      [30.5, 0.9, -0.7],
      [31.3, 0.1, -0.9],
    ],
    ring = ([X, r, u], i, n = 20) => {
      const a = (i / n) * 2 * Math.PI;
      return [X, u + Math.sin(a) * r, Math.cos(a) * r];
    };
  for (let j = 1; j < R.length; j++)
    for (let i = 0; i < 20; i++)
      b.quad(j < 3 ? blue : skin, PLAIN, ring(R[j - 1], i), ring(R[j], i), ring(R[j], i + 1), ring(R[j - 1], i + 1));
  const slab = (c, p, h) => {
    const u = p.map(q => [q[0], q[1] + h / 2, q[2]]),
      d = p.map(q => [q[0], q[1] - h / 2, q[2]]),
      n = p.length;
    for (let i = 1; i < n - 1; i++) {
      b.tri(c, PLAIN, u[0], u[i], u[i + 1]);
      b.tri(c, PLAIN, u[0], u[i + 1], u[i]);
      b.tri(c, PLAIN, d[0], d[i], d[i + 1]);
      b.tri(c, PLAIN, d[0], d[i + 1], d[i]);
    }
    for (let i = 0; i < n; i++) b.quad(c, PLAIN, d[i], d[(i + 1) % n], u[(i + 1) % n], u[i]);
  };
  for (const s of [-1, 1]) {
    slab(
      grey,
      [
        [7.5, -1.4, s * 2.4],
        [-3, 0.2, s * 21],
        [-9.5, 1.4, s * 30],
        [-10.5, 1.4, s * 30],
        [-7, 0.2, s * 20],
        [-5, -1.2, s * 10],
        [-5.5, -1.4, s * 2.4],
      ],
      0.45,
    );
    slab(
      grey,
      [
        [-22.5, 1.4, s * 1],
        [-28, 1.9, s * 9.8],
        [-30, 1.9, s * 9.8],
        [-28.5, 1.4, s * 1],
      ],
      0.25,
    );
    for (const [e, r] of [[0, 1]].map(v => [v[0] + 5, 1.75 * v[1]])) {
      const E = [
        [e - 5, 0.7],
        [e - 1, r],
        [e + 1, r],
        [e + 1.8, r * 0.88],
      ];
      for (let j = 1; j < 4; j++)
        for (let i = 0; i < 14; i++) {
          const o = ([X, q], k) => [
            X,
            -2.7 + Math.sin((k / 14) * 6.2832) * q,
            s * 9.8 + Math.cos((k / 14) * 6.2832) * q,
          ];
          b.quad(j == 3 ? grey : skin, PLAIN, o(E[j - 1], i), o(E[j], i), o(E[j], i + 1), o(E[j - 1], i + 1));
        }
      b.box(DARK, PLAIN, e + 1.2, e + 1.3, -3.9, -1.5, s * 9.8 - 1.2, s * 9.8 + 1.2);
    }
    b.box([0.05, 0.05, 0.05], PLAIN, -5, -2.4, -5.2, -4, s * 4.4 - 0.7, s * 4.4 + 0.7);
    b.box(grey, PLAIN, -3.9, -3.5, -4.2, -1.5, s * 4.4 - 0.2, s * 4.4 + 0.2);
    // Row of windows
    b.box(DARK, PLAIN, -17, 21, 0.45, 0.75, s * 2.86 - 0.05, s * 2.86 + 0.05);
  }
  b.box([0.05, 0.05, 0.05], PLAIN, 23, 24, -5.2, -4.2, -0.5, 0.5);
  b.box(grey, PLAIN, 23.3, 23.7, -4.4, -2, -0.2, 0.2);
  b.box(DARK, GLASS, 28.4, 29.6, 0.35, 0.75, -0.95, 0.95);
  for (const s of [-1, 1]) {
    const f = [
      [-19, 2.4, s * 0.22],
      [-27, 11.5, s * 0.12],
      [-31, 11.5, s * 0.12],
      [-28.5, 2, s * 0.22],
    ];
    b.quad(blue, PLAIN, ...(s > 0 ? f.reverse() : f));
  }
};

// The rust-red lattice over the entrance of the hospital
const hospital = (b, ground) => {
  const x = -7552,
    z = 3123;
  b.at(x, ground(x, z), z, -7);
  const h = (u, v) => 6.6 + v * 0.16 + Math.max(0, u - 8) * 0.03;
  for (let u = -24; u <= 24; u += 2) b.beam(RUST, PLAIN, [u, h(u, -9), -9], [u, h(u, 7), 7], 0.22);
  for (let v = -9; v <= 7; v += 2) b.beam(RUST, PLAIN, [-24, h(-24, v), v], [24, h(24, v), v], v == 7 ? 0.5 : 0.2);
  for (let u = -24; u <= 24; u += 8) {
    b.beam(RUST, PLAIN, [u, -1, 5.5], [u, h(u, 5.5), 5.5], 0.3);
    b.beam(RUST, PLAIN, [u, 4, 5.5], [u, h(u, 1), 1], 0.2);
  }
};

// Orongo: low houses of flat stones with grass on top, in rows along the rim. About 50 stand there; their exact places are not mapped, so these follow the rim
const orongo = (b, ground) => {
  const r = rng(5),
    P = [
      [-9812, 7318],
      [-9793, 7357],
      [-9768, 7402],
      [-9742, 7443],
      [-9722, 7470],
    ],
    n = 24;
  const at = s => {
    let l = s;
    for (let i = 1; i < P.length; i++) {
      const [a, c] = [P[i - 1], P[i]],
        d = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (l <= d || i == P.length - 1) {
        const u = [(c[0] - a[0]) / d, (c[1] - a[1]) / d];
        return [a[0] + u[0] * l, a[1] + u[1] * l, u];
      }
      l -= d;
    }
  };
  for (const [off, s0, s1] of [
    [-3, 8, 132],
    [5, 12, 122],
    [13, 24, 108],
  ])
    for (let s = s0; s < s1; ) {
      const L = 7.5 + 9 * r(),
        w = 2.3 + 1.5 * r(),
        [x0, z0, u] = at(s + L / 2),
        o = off + (r() - 0.5) * 3.4,
        // Away from the crater, whose middle is to the north-east
        x = x0 - u[1] * o,
        z = z0 + u[0] * o,
        a = deg(...u) + (r() - 0.5) * 13,
        H = 1.35 + 0.35 * r();
      s += L * (0.86 + 0.3 * r() ** 3);
      const t = (a * Math.PI) / 180,
        E = [];
      let lo = 1e9,
        hi = -1e9;
      for (let i = 0; i < n; i++) {
        const c = Math.cos((i / n) * 2 * Math.PI),
          q = Math.sin((i / n) * 2 * Math.PI),
          e = [(Math.sign(c) * Math.abs(c) ** 0.65 * L) / 2, -Math.sign(q) * Math.abs(q) ** 0.65 * w],
          g = ground(x + e[0] * Math.cos(t) + e[1] * Math.sin(t), z - e[0] * Math.sin(t) + e[1] * Math.cos(t));
        lo = Math.min(lo, g);
        hi = Math.max(hi, g);
        E.push([...e, g]);
      }
      b.at(x, lo, z, a);
      // The roof leans with the ground, half as much
      const top = H + (hi - lo) / 2,
        lean = e => (e[2] - (hi + lo) / 2) * 0.6,
        FELL = [0.125, 0.135, 0.052];
      for (let i = 0; i < n; i++) {
        const [p, q] = [E[i], E[(i + 1) % n]],
          k = 0.93;
        b.quad(
          [0.19, 0.17, 0.155],
          SLATE,
          [p[0], -1, p[1]],
          [q[0], -1, q[1]],
          [q[0] * k, top + lean(q), q[1] * k],
          [p[0] * k, top + lean(p), p[1] * k],
        );
        for (const [m0, m1, h0, h1] of [
          [0.97, 0.7, 0, 0.3],
          [0.7, 0, 0.3, 0.4],
        ]) {
          const f = (e, m, h) => [e[0] * m, top + h + lean(e) * m, e[1] * m];
          if (m1) b.quad(FELL, GRASS, f(p, m0, h0), f(q, m0, h0), f(q, m1, h1), f(p, m1, h1));
          else b.tri(FELL, GRASS, f(p, m0, h0), f(q, m0, h0), [0, top + h1, 0]);
        }
      }
      // The small doors look out to sea
      for (const d of L > 11 ? [-0.22, 0.2] : [0])
        b.box(
          [0.012, 0.011, 0.01],
          PLAIN,
          d * L - 0.28,
          d * L + 0.28,
          -0.6,
          top + lean(E[18]) - 0.95,
          w * 0.7,
          w * 0.985,
        );
    }
  // Boulders with carvings at Mata Ngarau, the end of the village
  return Array.from({ length: 46 }, () => {
    const a = r() * 7,
      d = 15 * Math.sqrt(r()),
      x = -9716 + Math.cos(a) * d,
      z = 7481 + Math.sin(a) * d * 0.7;
    return [x, ground(x, z) + 0.2, z, 0.7 + 1.5 * r() * r(), 1];
  });
};

const boat = b => {
  const n = 10,
    s = i => {
      const t = i / n,
        w = 0.95 * Math.min(1, (1 - t ** 3.2) * (0.8 + 0.5 * t));
      return [t * 7 - 3.2, w, 0.75 + 0.5 * t * t];
    };
  for (let i = 0; i < n; i++) {
    const [x0, w0, h0] = s(i),
      [x1, w1, h1] = s(i + 1);
    for (const e of [-1, 1]) {
      const q = [
        [x0, h0, e * w0],
        [x0, -0.3, e * w0 * 0.55],
        [x1, -0.3 + 0.03 * i, e * w1 * 0.55],
        [x1, h1, e * w1],
      ];
      b.quad([1, 1, 1], PLAIN, ...(e > 0 ? q : [...q].reverse()));
      b.quad([0.45, 0.4, 0.33], PLAIN, ...(e > 0 ? [...q].reverse() : q).map(v => [v[0], v[1], v[2] * 0.93]));
      b.beam([0.85, 0.85, 0.8], PLAIN, [x0, h0, e * w0], [x1, h1, e * w1], 0.1);
    }
    b.quad(
      [0.3, 0.24, 0.18],
      PLAIN,
      [x0, 0.1, w0 * 0.68],
      [x1, 0.1, w1 * 0.68],
      [x1, 0.1, -w1 * 0.68],
      [x0, 0.1, -w0 * 0.68],
    );
  }
  b.box([0.6, 0.6, 0.55], PLAIN, -3.25, -3.15, -0.2, 0.75, -0.75, 0.75);
  for (const x of [-1.6, 0, 1.5]) b.box([0.35, 0.22, 0.12], PLAIN, x - 0.15, x + 0.15, 0.5, 0.58, -0.85, 0.85);
  b.box([0.06, 0.06, 0.07], PLAIN, -3.7, -3.25, 0.3, 1.2, -0.2, 0.2);
  return b.done();
};
const car = b => {
  b.box([1, 1, 1], PLAIN, -2.1, 2.1, 0.35, 0.95, -0.87, 0.87);
  const p = [
    [-1.75, 0.95],
    [-1.3, 1.55],
    [0.5, 1.55],
    [1.15, 0.95],
  ];
  for (const s of [-1, 1]) {
    const f = p.map(q => [q[0], q[1], s * (q[1] > 1 ? 0.7 : 0.82)]);
    b.quad(DARK, PLAIN, ...(s > 0 ? [f[0], f[3], f[2], f[1]] : f));
    for (const x of [-1.35, 1.35])
      b.box([0.02, 0.02, 0.02], PLAIN, x - 0.33, x + 0.33, 0, 0.66, s * 0.8 - 0.1, s * 0.8 + 0.1);
  }
  const e = (i, s) => [p[i][0], p[i][1], s * (p[i][1] > 1 ? 0.7 : 0.82)];
  b.quad(DARK, PLAIN, e(0, 1), e(1, 1), e(1, -1), e(0, -1));
  b.quad([0.9, 0.9, 0.9], PLAIN, e(1, 1), e(2, 1), e(2, -1), e(1, -1));
  b.quad(DARK, PLAIN, e(2, 1), e(3, 1), e(3, -1), e(2, -1));
  return b.done();
};
const lamp = b => {
  const c = [0.17, 0.13, 0.1];
  b.beam(c, PLAIN, [0, -1, 0], [0, 7.6, 0], 0.2);
  b.beam([0.4, 0.4, 0.4], PLAIN, [0, 7, 0], [0, 7.7, 1.7], 0.08);
  b.box([0.6, 0.6, 0.58], PLAIN, -0.12, 0.12, 7.6, 7.74, 1.5, 2.2);
  return b.done();
};
const grave = b => {
  for (const [x0, x1, z0, z1] of [
    [-0.5, 0.5, 0.95, 1.05],
    [-0.5, 0.5, -1.05, -0.95],
    [-0.5, -0.4, -1, 1],
    [0.4, 0.5, -1, 1],
  ])
    b.box([0.95, 0.95, 0.93], PLAIN, x0, x1, -0.4, 0.3, z0, z1);
  b.box([0.25, 0.2, 0.13], PLAIN, -0.42, 0.42, -0.4, 0.14, -0.97, 0.97);
  b.box([1, 1, 1], PLAIN, -0.07, 0.07, 0, 1.25, -1.08, -0.94);
  b.box([1, 1, 1], PLAIN, -0.36, 0.36, 0.78, 0.92, -1.08, -0.94);
  return b.done();
};
const inside = (o, x, z) => {
  let c = false;
  for (let i = 0, j = o.length - 1; i < o.length; j = i++)
    if (o[i][1] > z != o[j][1] > z && x < ((o[j][0] - o[i][0]) * (z - o[i][1])) / (o[j][1] - o[i][1]) + o[i][0]) c = !c;
  return c;
};

// Everything at once. D: head of town.bin, ground: height at a point. Returns
// solid: [geometry, how far it shows], many: { geometry, list of [x, y, z, degrees, size, colour], far }, rocks
export const town = (D, ground) => {
  const solid = [],
    many = [],
    add = (f, far) => {
      const b = builder();
      f(b);
      solid.push([b.done(), far]);
    };
  const by = k => D.domes.filter(d => d.k == k);
  add(b => domes(b, by('eco'), ground), 9000);
  add(b => domes(b, by('explora'), ground), 9000);
  add(b => {
    domes(b, by('hospital'), ground);
    hospital(b, ground);
  }, 9000);
  add(b => {
    domes(b, by('market'), ground);
    if (D.church) church(b, D.church, ground);
  }, 9000);
  add(b => {
    domes(b, by('airport'), ground);
    airport(b, D.tower, ground);
  }, 9000);
  let rocks;
  add(b => (rocks = orongo(b, ground)), 7000);
  add(b => {
    for (const [x, z, r] of D.tanks) {
      b.at(x, ground(x, z), z);
      b.lathe(
        WHITE,
        PLAIN,
        [
          [r, -2],
          [r, 11],
          [r * 0.6, 12],
          [0, 12.3],
        ],
        28,
      );
    }
  }, 9000);
  // Dry stone walls, about one metre high
  add(b => {
    for (const w of [...D.walls, D.graves.flat()])
      for (let i = 0; i + 3 < w.length; i += 2) {
        const [x0, z0, x1, z1] = w.slice(i, i + 4),
          l = Math.hypot(x1 - x0, z1 - z0),
          n = Math.max(1, Math.round(l / 8));
        for (let j = 0; j < n; j++) {
          const p = u => [x0 + (x1 - x0) * u, z0 + (z1 - z0) * u],
            [a, c] = [p(j / n), p((j + 1) / n)],
            ya = ground(...a),
            yc = ground(...c),
            m = l / n;
          b.at(a[0], ya, a[1], deg(x1 - x0, z1 - z0));
          const d = yc - ya,
            t = 0.36;
          b.quad(STONE, DRY, [0, -0.8, t], [m, d - 0.8, t], [m, d + 1.05, t * 0.8], [0, 1.05, t * 0.8]);
          b.quad(STONE, DRY, [m, d - 0.8, -t], [0, -0.8, -t], [0, 1.05, -t * 0.8], [m, d + 1.05, -t * 0.8]);
          b.quad(STONE, DRY, [0, 1.05, t * 0.8], [m, d + 1.05, t * 0.8], [m, d + 1.05, -t * 0.8], [0, 1.05, -t * 0.8]);
        }
      }
  }, 3500);
  // Tahai: the stone footings of two boat-shaped houses (hare vaka) and a stone hen house (hare moa)
  add(b => {
    for (const [x, z, L, a] of [
      [-8083, 1959, 14, 20],
      [-8076, 1963, 11, 20],
    ]) {
      b.at(x, ground(x, z), z, a);
      for (let i = 0; i < 40; i++) {
        const t = (i / 40) * 2 * Math.PI,
          u = (Math.cos(t) * L) / 2,
          v = Math.sin(t) * 1.3 * (1 - (0.35 * (2 * u)) / L / 2);
        b.box([0.12, 0.105, 0.095], PLAIN, u - 0.32, u + 0.32, -0.6, 0.42, v - 0.16, v + 0.16);
      }
    }
    b.at(-7956, ground(-7956, 1941), 1941, 75);
    b.box(STONE, DRY, -7, 7, -1, 1.7, -1.4, 1.4);
    // Harbour of Hanga Roa: light masts of the stadium, and the green light at the mouth
    for (const [x, z] of [
      [-8478, 2748],
      [-8462, 2700],
      [-8412, 2795],
      [-8390, 2745],
    ]) {
      b.at(x, ground(x, z), z, 20);
      b.beam([0.5, 0.5, 0.5], PLAIN, [0, -1, 0], [0, 19, 0], 0.22);
      b.box([0.5, 0.5, 0.5], PLAIN, -1.3, 1.3, 18.8, 20, -0.12, 0.12);
    }
  }, 3500);
  const r = rng(3);
  // Fishing boats: moored side by side in Hanga Roa o Tai, a few in Hanga Piko. Places invented
  const hull = [
      [0.55, 0.09, 0.04],
      [0.68, 0.5, 0.08],
      [0.05, 0.2, 0.48],
      [0.1, 0.42, 0.3],
      [0.7, 0.7, 0.68],
      [0.6, 0.2, 0.05],
      [0.2, 0.45, 0.6],
    ],
    B = [];
  for (const [x, z, dx, dz, n, a] of [
    [-8521, 2693, 2.8, 0.9, 9, 84],
    [-8516, 2716, 9, -5, 3, 30],
    [-9354, 3435, 2.9, 0.5, 8, 84],
  ])
    for (let i = 0; i < n; i++)
      B.push([x + dx * i, 0.1, z + dz * i, a + (r() - 0.5) * 16, 0.9 + 0.25 * r(), hull[Math.floor(r() * 7)]]);
  many.push({ g: boat(builder()), l: B, far: 2500 });
  const paint = [
    [0.62, 0.62, 0.6],
    [0.62, 0.62, 0.6],
    [0.33, 0.34, 0.35],
    [0.05, 0.05, 0.055],
    [0.26, 0.03, 0.028],
    [0.05, 0.1, 0.24],
    [0.2, 0.2, 0.2],
  ];
  many.push({ g: car(builder()), l: D.cars.map(([x, z, a, c]) => [x, ground(x, z), z, a, 1, paint[c]]), far: 1500 });
  many.push({ g: lamp(builder()), l: D.lamps.map(([x, z, a]) => [x, ground(x, z), z, a, 1, [1, 1, 1]]), far: 1800 });
  // Graves in rows inside the mapped edge of both cemeteries. One by one they are invented
  const G = [];
  for (const [o, a, k] of [
    [D.graves, 0.25, 0.8],
    [D.old, 0.1, 0.55],
  ]) {
    const x = o.map(p => p[0]),
      z = o.map(p => p[1]),
      cx = (Math.min(...x) + Math.max(...x)) / 2,
      cz = (Math.min(...z) + Math.max(...z)) / 2;
    for (let i = -34; i <= 34; i++)
      for (let j = -22; j <= 22; j++) {
        const u = j * 3.6 + (r() - 0.5) * 0.7,
          v = i * 1.9 + (r() - 0.5) * 0.5,
          X = cx + u * Math.cos(a) - v * Math.sin(a),
          Z = cz + u * Math.sin(a) + v * Math.cos(a);
        if (!inside(o, X, Z) || r() > k || i % 9 == 0 || Math.abs(u) < 1.6) continue;
        const t = 0.45 + 0.4 * r(),
          c = r() < 0.75 ? [t + 0.05, t + 0.05, t + 0.03] : r() < 0.5 ? [0.12, 0.11, 0.1] : [0.3, 0.12, 0.08];
        G.push([X, ground(X, Z), Z, 180 + (r() - 0.5) * 6 - (a * 180) / Math.PI + 90, 0.85 + 0.35 * r(), c]);
      }
  }
  many.push({ g: grave(builder()), l: G, far: 1600 });
  return { solid, many, rocks };
};
