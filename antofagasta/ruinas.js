// The ruins of Huanchaca by hand. The plan is measured on a photo taken from straight above, and set on the outline of the map: px to the north, py to the east, 7.9 for a metre. The heights are by eye, from photos taken from the plaza in front and from the side. The west is in front, lower
import * as T from 'three';
const K = 7.9,
  // From the plan to the page: x east, z south
  X = (px, py) => -1386.1 + ((px - 90) / K) * 0.1668 - ((675 - py) / K) * 0.986,
  Z = (px, py) => 4474.2 - ((px - 90) / K) * 0.986 - ((675 - py) / K) * 0.1668;
// Terraces: px, px, py, py, height above the sea
const FLOORS = [
  [-115, 700, 36, 126, 46.5],
  [-115, 702, 126, 236, 49.5],
  [-505, 655, 236, 386, 52.5],
  [40, 742, 386, 528, 60],
  [80, 760, 528, 676, 62.5],
  [768, 1243, 204, 290, 49.5],
  [848, 1330, 290, 412, 56.5],
  [785, 1330, 412, 540, 60],
  [800, 1330, 540, 676, 62.5],
];
export function createRuins({ S, T: _, patch, free, mark, lite }) {
  const P = [],
    N = [],
    I = [];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    quad = (a, b, c, d) => {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
        l = Math.hypot(...n) || 1,
        i = P.length / 3;
      for (const p of [a, b, c, d]) {
        P.push(...p);
        N.push(n[0] / l, n[1] / l, n[2] / l);
      }
      I.push(i, i + 1, i + 2, i, i + 2, i + 3);
    };
  // A wall or a block over a rectangle of the plan. worn: how uneven its top is, in metres
  const block = (x0, x1, y0, y1, lo, hi, worn = 0.35, lean = 0) => {
    const long = x1 - x0 > y1 - y0,
      L = (long ? x1 - x0 : y1 - y0) / K,
      n = Math.max(1, Math.min(60, Math.round(L / 1.6))),
      H = Array.from({ length: n + 1 }, () => hi - worn * rnd() - (rnd() > 0.88 ? worn * 1.6 * rnd() : 0)),
      e = lean * K,
      at = (t, s, y) => {
        const g = y > lo ? 0 : e,
          a = long ? x0 - g + (x1 - x0 + 2 * g) * t : s ? x1 + g : x0 - g,
          b = long ? (s ? y1 + g : y0 - g) : y0 - g + (y1 - y0 + 2 * g) * t;
        return [X(a, b), y, Z(a, b)];
      };
    for (let i = 0; i < n; i++) {
      const t = i / n,
        u = (i + 1) / n,
        q = [at(t, 0, lo), at(u, 0, lo), at(u, 0, H[i + 1]), at(t, 0, H[i])],
        r = [at(u, 1, lo), at(t, 1, lo), at(t, 1, H[i]), at(u, 1, H[i + 1])],
        p = [at(t, 0, H[i]), at(u, 0, H[i + 1]), at(u, 1, H[i + 1]), at(t, 1, H[i])];
      // The plan is a mirror when the long side goes the other way
      for (const f of [q, r, p]) long ? quad(...f) : quad(f[3], f[2], f[1], f[0]);
    }
    for (const [t, h] of [
      [0, H[0]],
      [1, H[n]],
    ]) {
      const f = [at(t, 1, lo), at(t, 0, lo), at(t, 0, h), at(t, 1, h)];
      (t === 1) !== !long ? quad(f[1], f[0], f[3], f[2]) : quad(...f);
    }
    mark(X((x0 + x1) / 2, (y0 + y1) / 2), Z((x0 + x1) / 2, (y0 + y1) / 2), hi);
  };
  for (const [a, b, c, d, h] of FLOORS) block(a, b, c, d, 38, h, 0.12, 0);
  // Low walls at the front, and the row of small pillars
  block(-115, 700, 34, 42, 40, 47.3, 0.7);
  block(-115, 702, 122, 130, 44, 50.1, 0.6);
  for (let i = -110; i < 660; i += 27) block(i, i + 10, 200, 226, 49, 50.6 + 0.8 * rnd(), 0.3);
  // Seven chambers in the photo, and the rest to the south, half fallen
  for (let i = 0; i < 11; i++) {
    const x = 602 - i * 105.5,
      h = i < 8 ? 59.4 : 57.6 - (i - 8) * 0.7;
    for (const s of [0, 41]) block(x + s, x + s + 11, 264, 357, 52, h, i < 8 ? 0.8 : 1.6);
    for (const y of [266, 290, 318, 348])
      if (rnd() > 0.12) block(x + 9, x + 43, y, y + 8, 52, h - 1.2 - 2.5 * rnd(), 1.2);
  }
  block(-505, 655, 383, 392, 52, 60.7, 0.5);
  // The terrace of the round tower: slabs, and the round bases of the furnaces
  for (const [a, b] of [
    [484, 548],
    [590, 655],
  ])
    for (const y of [416, 446, 480, 508]) block(a, b, y, y + 13, 59.5, 60.7, 0.15);
  const round = (px, py, r0, r1, lo, hi, hole) => {
    const n = lite ? 28 : 48,
      c = [X(px, py), Z(px, py)],
      p = (i, r, y) => [c[0] + Math.sin((i / n) * 2 * Math.PI) * r, y, c[1] + Math.cos((i / n) * 2 * Math.PI) * r],
      up = i => hi - (hole ? 0.35 * Math.abs(Math.sin(i * 5.3) * Math.cos(i * 2.9)) * (i % n ? 1 : 0) : 0);
    for (let i = 0; i < n; i++) {
      quad(p(i, r0, lo), p(i + 1, r0, lo), p(i + 1, r1, up((i + 1) % n)), p(i, r1, up(i % n)));
      quad(
        p(i, r1, up(i % n)),
        p(i + 1, r1, up((i + 1) % n)),
        p(i + 1, hole || 0, hi - 0.1),
        p(i, hole || 0, hi - 0.1),
      );
      if (hole) quad(p(i, hole, hi - 0.1), p(i + 1, hole, hi - 0.1), p(i + 1, hole, hi - 6), p(i, hole, hi - 6));
    }
    if (hole)
      for (let i = 0; i < n; i++) quad(p(i, hole, hi - 6), p(i + 1, hole, hi - 6), p(i, 0, hi - 6), p(i, 0, hi - 6));
    mark(c[0], c[1], hi);
  };
  round(705, 478, 4.75, 4.2, 59.5, 72.4, 1.4);
  for (const x of [168, 209, 250, 291, 332, 373, 415, 457])
    round(x, 490, x < 220 ? 1.9 : 1.3, x < 220 ? 1.8 : 1.3, 59.5, x < 220 ? 61.4 : 60.5);
  // The high walls that held the roofs of the upper terrace: they climb the hill in steps
  const fin = (x, w = 23) => {
    const t = 1.2 * rnd();
    block(x - 2, x + w + 3, 540, 578, 61, 71.0 - t * 0.6, 0.7);
    block(x - 4, x + w - 2, 574, 612, 61, 74.4 - t * 0.5, 0.6);
    block(x - 8, x + w - 7, 608, 676, 61, 75.6 - t * 0.4, 0.5);
  };
  for (const x of [97, 187, 279, 371, 462, 553, 641, 729, 829, 919, 1042, 1131, 1217, 1306]) fin(x);
  // Between them, steps of earth up to the hill
  for (const [a, b] of [
    [100, 745],
    [835, 1310],
  ])
    [600, 622, 645, 664].forEach((y, i) => block(a, b, y, 678, 60, 63.6 + i * 1.75, 0.15));
  block(105, 745, 524, 534, 58, 63.2, 0.5);
  // The part of the north: two plain walls in front, and rooms behind
  block(770, 1243, 204, 216, 40, 50.6, 0.5);
  block(850, 1330, 288, 300, 46, 57.6, 0.5);
  block(848, 868, 290, 380, 46, 57.4, 0.6);
  for (let i = 0; i < 9; i++) block(800 + i * 48, 812 + i * 48, 222, 243, 49, 50.5, 0.3);
  for (const [a, b, c, d, h] of [
    [802, 814, 414, 500, 66],
    [846, 856, 414, 452, 65],
    [914, 932, 414, 515, 68],
    [940, 958, 416, 515, 69],
    [802, 960, 412, 420, 64.4],
    [1145, 1160, 418, 500, 68],
    [1182, 1204, 424, 520, 69],
    [985, 1190, 486, 500, 65.4],
    [985, 1190, 508, 542, 64.6],
    [1028, 1085, 455, 464, 64.6],
    [1205, 1225, 488, 560, 68],
    [1240, 1330, 508, 520, 66.6],
    [870, 885, 490, 530, 64.5],
    [898, 922, 490, 530, 65],
    [808, 822, 490, 540, 66],
  ])
    block(a, b, c, d, 58, h, 0.8);
  const g = new T.BufferGeometry(),
    at = (n, a) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), 3).onUpload(free));
  at('position', P);
  at('normal', N);
  g.setIndex(new T.BufferAttribute(new Uint32Array(I), 1).onUpload(free));
  g.computeBoundingSphere();
  const m = patch(new T.MeshLambertMaterial({ side: T.DoubleSide }), {
      v: 'varying vec3 vN2;',
      vm: 'vN2=normal;',
      f: `varying vec3 vN2;float h2(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
// Blocks of stone in uneven rows. x: how much joint, y: a number for each stone
vec2 stones(vec2 q,float px){q.y+=.10*sin(q.x*.9)+.07*sin(q.x*2.3+1.);float r=floor(q.y/.48),k=h2(vec2(r,3.));q.x+=k*7.;float l=mix(.55,1.1,h2(vec2(r,9.))),c=floor(q.x/l);
vec2 f=vec2(fract(q.x/l)*l,fract(q.y/.48)*.48),e=min(f,vec2(l,.48)-f);float d=min(e.x,e.y);return vec2(smoothstep(.075+px,.01,d),h2(vec2(c,r)));}`,
      col: `float dc=length(vW-cameraPosition),px=dc*.0011;vec3 n=normalize(vN2);float up=smoothstep(.5,.8,abs(n.y));
vec2 q=vec2(dot(vW.xz,abs(n.x)>abs(n.z)?vec2(.17,.986):vec2(.986,-.17)),vW.y);vec2 s=stones(q,px*.7);float k=1.-smoothstep(.10,.55,px);
float a=texture2D(uN,q/13.).r,b=texture2D(uN,vec2(q.x/4.3,q.y/19.)).r,c=texture2D(uN,vW.xz/3.7).r,d=texture2D(uN,vW.xz/21.).r;
vec3 w=mix(vec3(.285,.185,.130),vec3(.425,.305,.220),a);w=mix(w,vec3(.36,.30,.25),step(.72,s.y)*k*.6);
w*=mix(1.,.82+.36*fract(s.y*7.3),k);w*=mix(1.,.62,s.x*k*.7);w*=.78+.44*b;
vec3 t=mix(vec3(.38,.285,.200),vec3(.50,.40,.295),c*.5+d*.5)*(.85+.3*c);diffuseColor.rgb=mix(w,t,up);`,
      nor: `{float k=1.-smoothstep(150.,900.,length(vW-cameraPosition));vec2 g=(texture2D(uN,vec2(vW.x+vW.z,vW.y)/2.7).gb-.502)*.5*k;normal=normalize(normal+(viewMatrix*vec4(g.x,g.y,-g.x,0.)).xyz);}`,
    }),
    o = new T.Mesh(g, m);
  o.castShadow = o.receiveShadow = true;
  S.add(o);
  return o;
}
